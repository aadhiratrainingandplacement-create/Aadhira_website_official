import logging
import smtplib
from email.mime.multipart import MIMEMultipart
from email.mime.text import MIMEText
from typing import Tuple, Optional
from app.config import settings

logger = logging.getLogger("aadhira.email")


def format_invitation_email(
    candidate_name: str,
    project_name: str,
    institution: str,
    domain: str,
    work_date: str,
    work_time: str,
    mode: str,
    location: str,
    requirements: Optional[str],
    yes_url: str,
    no_url: str,
    interview_url: str,
) -> Tuple[str, str, str]:
    """
    Constructs the Subject, Plain Text Body, and Rich HTML Body
    for the Trainer Opportunity & Availability Confirmation Email.
    """
    subject = "Aadhira Trainer Opportunity – Availability Confirmation"
    clean_reqs = requirements.strip() if requirements else "Standard curriculum & training requirements."

    # Plain text version matching prompt specifications exactly
    text_body = f"""Hello {candidate_name},

We would like to consider you for a trainer opportunity with Aadhira Placements & Training.

Project:
{project_name}

Institution:
{institution}

Domain:
{domain}

Work Date:
{work_date}

Work Time:
{work_time}

Mode:
{mode}

Location:
{location}

Requirements:
{clean_reqs}

Please confirm whether you are available to work with us at the above date and time:

[ YES, I AM AVAILABLE ]
{yes_url}

[ NO, I AM NOT AVAILABLE ]
{no_url}

AI Interview:
{interview_url}

Thank you,
Aadhira Placements & Training Team
"""

    # Rich Institutional HTML version
    html_body = f"""<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>{subject}</title>
  <style>
    body {{ font-family: 'Segoe UI', -apple-system, BlinkMacSystemFont, Roboto, Helvetica, Arial, sans-serif; background-color: #f7f9f6; margin: 0; padding: 24px; color: #1e293b; }}
    .card {{ max-width: 600px; margin: 0 auto; background: #ffffff; border: 1px solid #e2e8f0; border-radius: 16px; overflow: hidden; box-shadow: 0 4px 12px rgba(0,0,0,0.05); }}
    .header {{ background: linear-gradient(135deg, #1b4332 0%, #081c15 100%); padding: 32px 24px; text-align: center; color: #ffffff; }}
    .badge {{ display: inline-block; padding: 4px 12px; background: rgba(82, 183, 136, 0.2); border: 1px solid #52b788; border-radius: 9999px; font-size: 11px; font-weight: 700; letter-spacing: 1px; text-transform: uppercase; color: #d8f3dc; margin-bottom: 8px; }}
    .title {{ margin: 0; font-size: 22px; font-weight: 800; letter-spacing: -0.5px; }}
    .content {{ padding: 32px 28px; }}
    .greeting {{ font-size: 16px; font-weight: 600; margin-bottom: 16px; color: #0f172a; }}
    .desc {{ font-size: 14px; line-height: 1.6; color: #475569; margin-bottom: 24px; }}
    .table-box {{ background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; padding: 20px; margin-bottom: 28px; }}
    .item-row {{ display: flex; padding: 8px 0; border-bottom: 1px solid #edf2f7; font-size: 13px; }}
    .item-row:last-child {{ border-bottom: none; }}
    .item-label {{ width: 120px; font-weight: 700; color: #64748b; text-transform: uppercase; font-size: 11px; letter-spacing: 0.5px; }}
    .item-val {{ flex: 1; font-weight: 600; color: #0f172a; }}
    .action-box {{ text-align: center; padding: 20px 0; }}
    .btn {{ display: inline-block; padding: 14px 28px; text-decoration: none; font-weight: 700; font-size: 14px; border-radius: 10px; margin: 6px 8px; transition: all 0.2s; }}
    .btn-yes {{ background-color: #2d6a4f; color: #ffffff !important; border: 1px solid #1b4332; }}
    .btn-no {{ background-color: #ffffff; color: #e11d48 !important; border: 1px solid #fecdd3; }}
    .interview-box {{ margin-top: 24px; padding: 16px; background: #e8f5e9; border: 1px solid #c8e6c9; border-radius: 12px; font-size: 13px; }}
    .interview-title {{ font-weight: 700; color: #1b4332; margin-bottom: 4px; }}
    .interview-link {{ color: #2d6a4f; word-break: break-all; font-weight: 600; }}
    .footer {{ background: #f8fafc; border-top: 1px solid #e2e8f0; padding: 20px; text-align: center; font-size: 12px; color: #94a3b8; }}
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="badge">Trainer Opportunity</div>
      <h1 class="title">Aadhira Placements &amp; Training</h1>
    </div>
    <div class="content">
      <div class="greeting">Hello {candidate_name},</div>
      <p class="desc">
        We would like to consider you for a premier trainer engagement with Aadhira Placements &amp; Training. Please review the project details below and confirm your schedule availability.
      </p>

      <div class="table-box">
        <table style="width: 100%; border-collapse: collapse; font-size: 13px;">
          <tr>
            <td style="padding: 6px 0; font-weight: 700; color: #64748b; font-size: 11px; text-transform: uppercase; width: 130px;">Project</td>
            <td style="padding: 6px 0; font-weight: 700; color: #0f172a;">{project_name}</td>
          </tr>
          <tr>
            <td style="padding: 6px 0; font-weight: 700; color: #64748b; font-size: 11px; text-transform: uppercase;">Institution</td>
            <td style="padding: 6px 0; font-weight: 600; color: #0f172a;">{institution}</td>
          </tr>
          <tr>
            <td style="padding: 6px 0; font-weight: 700; color: #64748b; font-size: 11px; text-transform: uppercase;">Domain</td>
            <td style="padding: 6px 0; font-weight: 600; color: #2d6a4f;">{domain}</td>
          </tr>
          <tr>
            <td style="padding: 6px 0; font-weight: 700; color: #64748b; font-size: 11px; text-transform: uppercase;">Work Date</td>
            <td style="padding: 6px 0; font-weight: 600; color: #0f172a;">{work_date}</td>
          </tr>
          <tr>
            <td style="padding: 6px 0; font-weight: 700; color: #64748b; font-size: 11px; text-transform: uppercase;">Work Time</td>
            <td style="padding: 6px 0; font-weight: 600; color: #0f172a;">{work_time}</td>
          </tr>
          <tr>
            <td style="padding: 6px 0; font-weight: 700; color: #64748b; font-size: 11px; text-transform: uppercase;">Mode &amp; Location</td>
            <td style="padding: 6px 0; font-weight: 600; color: #0f172a;">{mode} &bull; {location}</td>
          </tr>
          <tr>
            <td style="padding: 6px 0; font-weight: 700; color: #64748b; font-size: 11px; text-transform: uppercase; vertical-align: top;">Requirements</td>
            <td style="padding: 6px 0; font-weight: 500; color: #334155; line-height: 1.4;">{clean_reqs}</td>
          </tr>
        </table>
      </div>

      <div style="text-align: center; margin-bottom: 20px;">
        <p style="font-weight: 700; font-size: 14px; margin-bottom: 16px; color: #0f172a;">
          Please confirm your availability to work with us at the above date and time:
        </p>
        <div class="action-box">
          <a href="{yes_url}" class="btn btn-yes" style="background-color: #2d6a4f; color: #ffffff !important; display: inline-block; padding: 12px 24px; text-decoration: none; border-radius: 8px; font-weight: bold; margin: 4px;">
            YES, I AM AVAILABLE
          </a>
          <a href="{no_url}" class="btn btn-no" style="background-color: #fff1f2; color: #be123c !important; border: 1px solid #fecdd3; display: inline-block; padding: 12px 24px; text-decoration: none; border-radius: 8px; font-weight: bold; margin: 4px;">
            NO, I AM NOT AVAILABLE
          </a>
        </div>
      </div>

      <div class="interview-box">
        <div class="interview-title">AI Assessment &amp; Interview Portal:</div>
        <p style="margin: 4px 0 8px 0; color: #2d6a4f; font-size: 12px;">
          You may also complete your automated screening interview at your convenience:
        </p>
        <a href="{interview_url}" class="interview-link">{interview_url}</a>
      </div>
    </div>
    <div class="footer">
      &copy; 2026 Aadhira Placements &amp; Training. All rights reserved.<br>
      This invitation was dispatched securely. Response links are cryptographically verified.
    </div>
  </div>
</body>
</html>
"""
    return subject, text_body, html_body


def send_invitation_email(
    to_email: str,
    candidate_name: str,
    project_name: str,
    institution: str,
    domain: str,
    work_date: str,
    work_time: str,
    mode: str,
    location: str,
    requirements: Optional[str],
    yes_url: str,
    no_url: str,
    interview_url: str,
) -> Tuple[bool, str]:
    """
    Sends the availability confirmation email using SMTP or logs it safely in development mode.
    Returns (success: bool, delivery_message: str).
    """
    subject, text_body, html_body = format_invitation_email(
        candidate_name=candidate_name,
        project_name=project_name,
        institution=institution,
        domain=domain,
        work_date=work_date,
        work_time=work_time,
        mode=mode,
        location=location,
        requirements=requirements,
        yes_url=yes_url,
        no_url=no_url,
        interview_url=interview_url,
    )

    # Check if real SMTP credentials are provided
    if not settings.smtp_host or not settings.smtp_host.strip():
        logger.info(
            f"[EMAIL DEV MODE] Simulation for recipient: {to_email}\n"
            f"Subject: {subject}\n"
            f"YES Link: {yes_url}\n"
            f"NO Link: {no_url}\n"
            f"Interview Link: {interview_url}"
        )
        return True, "Email dispatched in development mode (logged to console; configure SMTP in .env for live delivery)."

    try:
        msg = MIMEMultipart("alternative")
        msg["Subject"] = subject
        msg["From"] = settings.smtp_from_email
        msg["To"] = to_email

        part1 = MIMEText(text_body, "plain", "utf-8")
        part2 = MIMEText(html_body, "html", "utf-8")
        msg.attach(part1)
        msg.attach(part2)

        if settings.smtp_use_tls:
            server = smtplib.SMTP(settings.smtp_host, settings.smtp_port, timeout=10)
            server.starttls()
        else:
            server = smtplib.SMTP(settings.smtp_host, settings.smtp_port, timeout=10)

        if settings.smtp_user and settings.smtp_password:
            server.login(settings.smtp_user, settings.smtp_password)

        server.sendmail(settings.smtp_from_email, [to_email], msg.as_string())
        server.quit()

        logger.info(f"Successfully sent invitation email to {to_email}")
        return True, f"Live email successfully delivered to {to_email} via SMTP."
    except Exception as e:
        logger.error(f"Failed to send email to {to_email} via SMTP: {e}", exc_info=True)
        return False, f"Failed to send email via SMTP: {str(e)}"


def format_selection_confirmation_email(
    candidate_name: str,
    project_name: str,
    institution: str,
    domain: str,
    work_date: str,
    work_time: str,
    mode: str,
    location: str,
    requirements: Optional[str] = None,
    allocated_by: Optional[str] = None,
) -> Tuple[str, str, str]:
    """
    Constructs Subject, Plain Text Body, and Rich HTML Body
    for the Trainer Selection & Project Allocation Confirmation Email.
    Never exposes internal ranking numbers, rubric scores, or other candidate details.
    """
    subject = f"Aadhira Trainer Selection Confirmation – {project_name}"
    clean_reqs = requirements.strip() if requirements else "Standard curriculum delivery and technical mentorship."

    text_body = f"""Hello {candidate_name},

Congratulations! We are pleased to inform you that you have been selected for the trainer engagement with Aadhira Placements & Training.

Engagement Details:
Project: {project_name}
Institution: {institution}
Domain: {domain}
Date: {work_date}
Time: {work_time}
Mode: {mode}
Location: {location}
Requirements: {clean_reqs}

Next Steps:
1. Please ensure your schedule is reserved for the specified dates and times.
2. Our coordination team will reach out with the final curriculum handouts, agenda, and logistical details prior to the session.
3. If you have any immediate questions or logistical requirements, please reply directly to this email.

Thank you,
Aadhira Placements & Training Team
"""

    html_body = f"""<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>{subject}</title>
  <style>
    body {{ font-family: 'Segoe UI', -apple-system, BlinkMacSystemFont, Roboto, Helvetica, Arial, sans-serif; background-color: #f7f9f6; margin: 0; padding: 24px; color: #1e293b; }}
    .card {{ max-width: 600px; margin: 0 auto; background: #ffffff; border: 1px solid #e2e8f0; border-radius: 16px; overflow: hidden; box-shadow: 0 4px 12px rgba(0,0,0,0.05); }}
    .header {{ background: linear-gradient(135deg, #1b4332 0%, #081c15 100%); padding: 32px 24px; text-align: center; color: #ffffff; }}
    .badge {{ display: inline-block; padding: 4px 14px; background: rgba(82, 183, 136, 0.25); border: 1px solid #52b788; border-radius: 9999px; font-size: 11px; font-weight: 800; letter-spacing: 1px; text-transform: uppercase; color: #d8f3dc; margin-bottom: 8px; }}
    .title {{ margin: 0; font-size: 22px; font-weight: 800; letter-spacing: -0.5px; }}
    .content {{ padding: 32px 28px; }}
    .greeting {{ font-size: 16px; font-weight: 700; margin-bottom: 12px; color: #0f172a; }}
    .desc {{ font-size: 14px; line-height: 1.6; color: #334155; margin-bottom: 24px; }}
    .table-box {{ background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; padding: 20px; margin-bottom: 24px; }}
    .steps-box {{ background: #f0fdf4; border: 1px solid #bbf7d0; border-radius: 12px; padding: 20px; margin-bottom: 24px; }}
    .steps-title {{ font-size: 14px; font-weight: 800; color: #166534; margin-bottom: 10px; }}
    .steps-list {{ margin: 0; padding-left: 20px; font-size: 13px; line-height: 1.6; color: #1e293b; }}
    .footer {{ background: #f8fafc; border-top: 1px solid #e2e8f0; padding: 20px; text-align: center; font-size: 12px; color: #94a3b8; }}
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="badge">&#10004; Selection Confirmed</div>
      <h1 class="title">Aadhira Placements &amp; Training</h1>
    </div>
    <div class="content">
      <div class="greeting">Hello {candidate_name},</div>
      <p class="desc">
        Congratulations! We are pleased to confirm that you have been selected for the following trainer engagement with <strong>Aadhira Placements &amp; Training</strong>.
      </p>

      <div class="table-box">
        <table style="width: 100%; border-collapse: collapse; font-size: 13px;">
          <tr>
            <td style="padding: 6px 0; font-weight: 700; color: #64748b; font-size: 11px; text-transform: uppercase; width: 130px;">Project</td>
            <td style="padding: 6px 0; font-weight: 700; color: #0f172a;">{project_name}</td>
          </tr>
          <tr>
            <td style="padding: 6px 0; font-weight: 700; color: #64748b; font-size: 11px; text-transform: uppercase;">Institution</td>
            <td style="padding: 6px 0; font-weight: 600; color: #0f172a;">{institution}</td>
          </tr>
          <tr>
            <td style="padding: 6px 0; font-weight: 700; color: #64748b; font-size: 11px; text-transform: uppercase;">Domain</td>
            <td style="padding: 6px 0; font-weight: 600; color: #2d6a4f;">{domain}</td>
          </tr>
          <tr>
            <td style="padding: 6px 0; font-weight: 700; color: #64748b; font-size: 11px; text-transform: uppercase;">Work Date</td>
            <td style="padding: 6px 0; font-weight: 600; color: #0f172a;">{work_date}</td>
          </tr>
          <tr>
            <td style="padding: 6px 0; font-weight: 700; color: #64748b; font-size: 11px; text-transform: uppercase;">Work Time</td>
            <td style="padding: 6px 0; font-weight: 600; color: #0f172a;">{work_time}</td>
          </tr>
          <tr>
            <td style="padding: 6px 0; font-weight: 700; color: #64748b; font-size: 11px; text-transform: uppercase;">Mode &amp; Location</td>
            <td style="padding: 6px 0; font-weight: 600; color: #0f172a;">{mode} &bull; {location}</td>
          </tr>
          <tr>
            <td style="padding: 6px 0; font-weight: 700; color: #64748b; font-size: 11px; text-transform: uppercase; vertical-align: top;">Requirements</td>
            <td style="padding: 6px 0; font-weight: 500; color: #334155; line-height: 1.4;">{clean_reqs}</td>
          </tr>
        </table>
      </div>

      <div class="steps-box">
        <div class="steps-title">Important Next Steps:</div>
        <ol class="steps-list">
          <li>Please confirm that your schedule is reserved for the specified dates and times.</li>
          <li>Our academic coordination team will share the session agenda, slide deck templates, and student roster shortly.</li>
          <li>For any scheduling or logistics queries, please reply directly to this confirmation email.</li>
        </ol>
      </div>
    </div>
    <div class="footer">
      &copy; 2026 Aadhira Placements &amp; Training. All rights reserved.<br>
      Official selection confirmation notice.
    </div>
  </div>
</body>
</html>
"""
    return subject, text_body, html_body


def send_selection_confirmation_email(
    to_email: str,
    candidate_name: str,
    project_name: str,
    institution: str,
    domain: str,
    work_date: str,
    work_time: str,
    mode: str,
    location: str,
    requirements: Optional[str] = None,
    allocated_by: Optional[str] = None,
) -> Tuple[bool, str]:
    """
    Sends the selection confirmation email via SMTP or logs in development mode.
    Returns (success: bool, delivery_message: str).
    """
    subject, text_body, html_body = format_selection_confirmation_email(
        candidate_name=candidate_name,
        project_name=project_name,
        institution=institution,
        domain=domain,
        work_date=work_date,
        work_time=work_time,
        mode=mode,
        location=location,
        requirements=requirements,
        allocated_by=allocated_by,
    )

    if not settings.smtp_host or not settings.smtp_host.strip():
        logger.info(
            f"[SELECTION EMAIL DEV MODE] Simulation for recipient: {to_email}\n"
            f"Subject: {subject}\n"
            f"Project: {project_name} at {institution}\n"
            f"Work Date: {work_date} ({work_time})"
        )
        return True, "Selection confirmation email logged in development mode (configure SMTP in .env for live delivery)."

    try:
        msg = MIMEMultipart("alternative")
        msg["Subject"] = subject
        msg["From"] = settings.smtp_from_email
        msg["To"] = to_email

        part1 = MIMEText(text_body, "plain", "utf-8")
        part2 = MIMEText(html_body, "html", "utf-8")
        msg.attach(part1)
        msg.attach(part2)

        if settings.smtp_use_tls:
            server = smtplib.SMTP(settings.smtp_host, settings.smtp_port, timeout=10)
            server.starttls()
        else:
            server = smtplib.SMTP(settings.smtp_host, settings.smtp_port, timeout=10)

        if settings.smtp_user and settings.smtp_password:
            server.login(settings.smtp_user, settings.smtp_password)

        server.sendmail(settings.smtp_from_email, [to_email], msg.as_string())
        server.quit()

        logger.info(f"Successfully sent selection confirmation email to {to_email}")
        return True, f"Selection email successfully delivered to {to_email} via SMTP."
    except Exception as e:
        logger.error(f"Failed to send selection email to {to_email} via SMTP: {e}", exc_info=True)
        return False, f"Failed to send selection email via SMTP: {str(e)}"


def format_rejection_email(
    candidate_name: str,
    project_name: str,
    institution: str,
    domain: str,
    reason: Optional[str] = None,
) -> Tuple[str, str, str]:
    """
    Constructs Subject, Plain Text Body, and Rich HTML Body
    for the Candidate Opportunity Status / Rejection Notification Email.
    Polite and encouraging tone thanking candidate, noting the score threshold for this specific project,
    and inviting them to participate in future placement/training opportunities.
    """
    subject = f"Aadhira Assessment Update – {project_name}"
    clean_reason = f"\nAdditional Feedback: {reason.strip()}\n" if reason and reason.strip() else ""

    text_body = f"""Hello {candidate_name},

Thank you for your interest in the trainer opportunity with Aadhira Placements & Training and for completing the technical evaluation for {project_name} at {institution}.

We appreciate the time and effort you dedicated to our assessment process. While your profile and technical domain knowledge were thoroughly reviewed, your assessment score for this specific engagement did not meet the required threshold for current allocation.{clean_reason}
Please note that our hiring decisions are opportunity-specific and do not preclude you from future engagements with Aadhira Placements & Training. Your candidate profile remains on file with our talent network, and our coordinators will reach out when matching requirements in {domain} arise.

We wish you continued success and look forward to the possibility of collaborating on upcoming engagements.

Warm regards,
Aadhira Placements & Training Team
"""

    html_body = f"""<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>{subject}</title>
  <style>
    body {{ font-family: 'Segoe UI', -apple-system, BlinkMacSystemFont, Roboto, Helvetica, Arial, sans-serif; background-color: #f7f9f6; margin: 0; padding: 24px; color: #1e293b; }}
    .card {{ max-width: 600px; margin: 0 auto; background: #ffffff; border: 1px solid #e2e8f0; border-radius: 16px; overflow: hidden; box-shadow: 0 4px 12px rgba(0,0,0,0.05); }}
    .header {{ background: linear-gradient(135deg, #1e293b 0%, #0f172a 100%); padding: 32px 24px; text-align: center; color: #ffffff; }}
    .badge {{ display: inline-block; padding: 4px 14px; background: rgba(148, 163, 184, 0.2); border: 1px solid #94a3b8; border-radius: 9999px; font-size: 11px; font-weight: 800; letter-spacing: 1px; text-transform: uppercase; color: #e2e8f0; margin-bottom: 8px; }}
    .title {{ margin: 0; font-size: 22px; font-weight: 800; letter-spacing: -0.5px; }}
    .content {{ padding: 32px 28px; }}
    .greeting {{ font-size: 16px; font-weight: 700; margin-bottom: 12px; color: #0f172a; }}
    .desc {{ font-size: 14px; line-height: 1.6; color: #334155; margin-bottom: 20px; }}
    .table-box {{ background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; padding: 18px; margin-bottom: 20px; }}
    .future-box {{ background: #f0fdf4; border: 1px solid #bbf7d0; border-radius: 12px; padding: 18px; margin-bottom: 20px; }}
    .future-title {{ font-size: 14px; font-weight: 800; color: #166534; margin-bottom: 8px; }}
    .footer {{ background: #f8fafc; border-top: 1px solid #e2e8f0; padding: 20px; text-align: center; font-size: 12px; color: #94a3b8; }}
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="badge">Application Update</div>
      <h1 class="title">Aadhira Placements &amp; Training</h1>
    </div>
    <div class="content">
      <div class="greeting">Hello {candidate_name},</div>
      <p class="desc">
        Thank you for your interest in the trainer opportunity with <strong>Aadhira Placements &amp; Training</strong> and for participating in our evaluation process for <strong>{project_name}</strong>.
      </p>
      <p class="desc">
        We carefully reviewed your technical evaluation. For this specific project engagement, the assessment score was below the required threshold for selection.
      </p>

      <div class="table-box">
        <table style="width: 100%; border-collapse: collapse; font-size: 13px;">
          <tr>
            <td style="padding: 5px 0; font-weight: 700; color: #64748b; font-size: 11px; text-transform: uppercase; width: 120px;">Project</td>
            <td style="padding: 5px 0; font-weight: 700; color: #0f172a;">{project_name}</td>
          </tr>
          <tr>
            <td style="padding: 5px 0; font-weight: 700; color: #64748b; font-size: 11px; text-transform: uppercase;">Institution</td>
            <td style="padding: 5px 0; font-weight: 600; color: #0f172a;">{institution}</td>
          </tr>
          <tr>
            <td style="padding: 5px 0; font-weight: 700; color: #64748b; font-size: 11px; text-transform: uppercase;">Domain</td>
            <td style="padding: 5px 0; font-weight: 600; color: #2d6a4f;">{domain}</td>
          </tr>
        </table>
      </div>

      <div class="future-box">
        <div class="future-title">Future Opportunities</div>
        <p style="margin: 0; font-size: 13px; line-height: 1.6; color: #1e293b;">
          Our evaluations are opportunity-specific. Your candidate profile remains active in our talent network, and we warmly invite you to apply for upcoming client workshops and technical placements as new opportunities arise.
        </p>
      </div>

      <p class="desc" style="margin-bottom: 0;">
        We sincerely appreciate your time and dedication, and wish you all the best in your professional endeavors.
      </p>
    </div>
    <div class="footer">
      &copy; 2026 Aadhira Placements &amp; Training. All rights reserved.<br>
      Automated placement coordination notice.
    </div>
  </div>
</body>
</html>
"""
    return subject, text_body, html_body


def send_rejection_email(
    to_email: str,
    candidate_name: str,
    project_name: str,
    institution: str,
    domain: str,
    reason: Optional[str] = None,
) -> Tuple[bool, str]:
    """
    Sends the polite candidate rejection / future opportunity email via SMTP or logs in development mode.
    Returns (success: bool, delivery_message: str).
    """
    subject, text_body, html_body = format_rejection_email(
        candidate_name=candidate_name,
        project_name=project_name,
        institution=institution,
        domain=domain,
        reason=reason,
    )

    if not settings.smtp_host or not settings.smtp_host.strip():
        logger.info(
            f"[REJECTION EMAIL DEV MODE] Simulation for recipient: {to_email}\n"
            f"Subject: {subject}\n"
            f"Project: {project_name} at {institution}\n"
            f"Reason: {reason or 'Below score threshold'}"
        )
        return True, "Rejection notification logged in development mode (configure SMTP in .env for live delivery)."

    try:
        msg = MIMEMultipart("alternative")
        msg["Subject"] = subject
        msg["From"] = settings.smtp_from_email
        msg["To"] = to_email

        part1 = MIMEText(text_body, "plain", "utf-8")
        part2 = MIMEText(html_body, "html", "utf-8")
        msg.attach(part1)
        msg.attach(part2)

        if settings.smtp_use_tls:
            server = smtplib.SMTP(settings.smtp_host, settings.smtp_port, timeout=10)
            server.starttls()
        else:
            server = smtplib.SMTP(settings.smtp_host, settings.smtp_port, timeout=10)

        if settings.smtp_user and settings.smtp_password:
            server.login(settings.smtp_user, settings.smtp_password)

        server.sendmail(settings.smtp_from_email, [to_email], msg.as_string())
        server.quit()

        logger.info(f"Successfully sent rejection email to {to_email}")
        return True, f"Rejection email successfully delivered to {to_email} via SMTP."
    except Exception as e:
        logger.error(f"Failed to send rejection email to {to_email} via SMTP: {e}", exc_info=True)
        return False, f"Failed to send rejection email via SMTP: {str(e)}"

