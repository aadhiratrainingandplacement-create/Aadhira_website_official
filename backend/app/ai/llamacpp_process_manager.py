import asyncio
import logging
import os
import subprocess
import sys
import time
import urllib.parse
from pathlib import Path
from typing import Optional

import httpx

from app.config import settings

logger = logging.getLogger("aadhira.llamacpp")

# Module-level variable holding the subprocess.Popen handle (None initially)
_llamacpp_process: Optional[subprocess.Popen] = None


async def start_llamacpp_server() -> Optional[bool]:
    """
    Spawns and manages the llama.cpp server subprocess if configured and enabled.
    Returns:
        True: Auto-start enabled and server ready within timeout.
        False: Auto-start enabled but failed (paths invalid or readiness timeout).
        None: Auto-start not enabled or not applicable.
    """
    global _llamacpp_process

    is_configured_provider = (
        getattr(settings, "ai_fallback_provider", None) == "llamacpp"
        or getattr(settings, "evaluator_fallback_provider", None) == "llamacpp"
        or settings.ai_provider == "llamacpp"
        or settings.evaluator_provider == "llamacpp"
    )

    if not (is_configured_provider and settings.llamacpp_auto_start):
        return None

    # Validate that binary path exists on disk
    if not settings.llamacpp_binary_path or not os.path.isfile(settings.llamacpp_binary_path):
        logger.error(
            f"llama.cpp auto-start aborted: binary path not found or invalid: '{settings.llamacpp_binary_path}'"
        )
        return False

    # Validate that model path exists on disk
    if not settings.llamacpp_model_path or not os.path.isfile(settings.llamacpp_model_path):
        logger.error(
            f"llama.cpp auto-start aborted: model path not found or invalid: '{settings.llamacpp_model_path}'"
        )
        return False

    # Derive port to launch on from llamacpp_base_url
    try:
        parsed_url = urllib.parse.urlparse(settings.llamacpp_base_url)
        port = parsed_url.port or 8080
    except Exception as exc:
        logger.error(f"Failed to parse port from llamacpp_base_url '{settings.llamacpp_base_url}': {exc}")
        port = 8080

    # Ensure backend/logs directory exists
    log_dir = Path(__file__).resolve().parent.parent.parent / "logs"
    log_dir.mkdir(parents=True, exist_ok=True)
    log_file_path = log_dir / "llamacpp_server.log"

    # Command line arguments
    cmd = [
        settings.llamacpp_binary_path,
        "-m", settings.llamacpp_model_path,
        "--port", str(port),
        "--ctx-size", "4096",
    ]
    if settings.llamacpp_model and settings.llamacpp_model.strip():
        cmd.extend(["--alias", settings.llamacpp_model.strip()])

    # On Windows, use CREATE_NEW_PROCESS_GROUP so it can be cleanly signaled later
    creationflags = 0
    if sys.platform == "win32":
        creationflags = subprocess.CREATE_NEW_PROCESS_GROUP

    try:
        log_file = open(log_file_path, "a", encoding="utf-8")
        log_file.write(f"\n--- Starting llama-server on port {port} at {time.strftime('%Y-%m-%d %H:%M:%S')} ---\n")
        log_file.flush()

        logger.info(
            f"Spawning llama.cpp fallback server on port {port} (logging to {log_file_path})..."
        )
        _llamacpp_process = subprocess.Popen(
            cmd,
            stdout=log_file,
            stderr=subprocess.STDOUT,
            creationflags=creationflags,
        )
    except Exception as exc:
        logger.error(f"Failed to spawn llama.cpp server subprocess: {exc}")
        return False

    # Poll server base URL (/models endpoint) every 2 seconds for up to 60 seconds
    health_url = settings.llamacpp_base_url.rstrip("/") + "/models"
    logger.info(f"Polling llama.cpp server readiness at {health_url} (up to 60s)...")

    start_time = time.monotonic()
    is_ready = False

    async with httpx.AsyncClient(timeout=2.0) as client:
        while time.monotonic() - start_time < 60:
            # Check if subprocess exited unexpectedly
            if _llamacpp_process.poll() is not None:
                logger.error(
                    f"llama.cpp server process exited unexpectedly with code {_llamacpp_process.returncode}. "
                    f"Check {log_file_path} for stderr output."
                )
                return False

            try:
                resp = await client.get(health_url)
                if resp.status_code == 200:
                    is_ready = True
                    break
            except (httpx.ConnectError, httpx.TimeoutException, httpx.HTTPError):
                pass

            await asyncio.sleep(2)

    if is_ready:
        logger.info("llama.cpp fallback server is ready")
        return True
    else:
        logger.warning(
            f"llama.cpp fallback server did not become ready within 60s timeout window (PID: {_llamacpp_process.pid}). "
            f"Check {log_file_path} for details."
        )
        return False


async def stop_llamacpp_server():
    """
    Terminates the running llama.cpp server subprocess on backend shutdown.
    Waits up to 10 seconds before force killing.
    """
    global _llamacpp_process
    if _llamacpp_process is not None and _llamacpp_process.poll() is None:
        logger.info(f"Stopping llama.cpp fallback server subprocess (PID {_llamacpp_process.pid})...")
        _llamacpp_process.terminate()
        try:
            for _ in range(20):  # 20 * 0.5s = 10s
                if _llamacpp_process.poll() is not None:
                    break
                await asyncio.sleep(0.5)
            else:
                logger.warning(f"llama.cpp server PID {_llamacpp_process.pid} did not terminate within 10s; force killing...")
                _llamacpp_process.kill()
                _llamacpp_process.wait(timeout=2)
        except Exception as exc:
            logger.error(f"Error while terminating llama.cpp server: {exc}")
        finally:
            logger.info("llama.cpp fallback server shutdown complete.")
            _llamacpp_process = None
