import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.database import Base, get_db
from app.main import app
from app.models.admin import Admin
from app.services.auth_service import hash_password, create_access_token
import os
os.environ["AI_PROVIDER"] = "mock"
os.environ["EVALUATOR_PROVIDER"] = "mock"
os.environ["STT_PROVIDER"] = "mock"

from app.config import settings
settings.ai_provider = "mock"
settings.evaluator_provider = "mock"
settings.stt_provider = "mock"

from app.ai.interviewer import ai_interviewer_service
from app.ai.providers.mock import MockProvider
ai_interviewer_service.provider = MockProvider()

from app.evaluation.evaluator import ai_evaluator_service
from app.evaluation.providers.mock import MockEvaluator
ai_evaluator_service.provider = MockEvaluator()

from app.stt.service import stt_service
from app.stt.providers.mock import MockSTTProvider
stt_service.provider = MockSTTProvider()

# Use in-memory SQLite database for isolated test execution
SQLALCHEMY_DATABASE_URL = "sqlite:///:memory:"

engine = create_engine(
    SQLALCHEMY_DATABASE_URL,
    connect_args={"check_same_thread": False},
    poolclass=StaticPool,
)
TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


@pytest.fixture(scope="function")
def db_session():
    """Create a fresh database schema for each test function."""
    Base.metadata.create_all(bind=engine)
    db = TestingSessionLocal()
    try:
        yield db
    finally:
        db.close()
        Base.metadata.drop_all(bind=engine)


@pytest.fixture(scope="function")
def client(db_session):
    """FastAPI TestClient with overridden database dependency."""
    def override_get_db():
        try:
            yield db_session
        finally:
            pass

    app.dependency_overrides[get_db] = override_get_db
    with TestClient(app) as c:
        yield c
    app.dependency_overrides.clear()


@pytest.fixture(scope="function")
def admin_user(db_session):
    """Seed a test admin user into the database."""
    admin = Admin(
        email="testadmin@aadhira.org",
        password_hash=hash_password("SecurePassword123!"),
        role="admin",
        is_active=True,
    )
    db_session.add(admin)
    db_session.commit()
    db_session.refresh(admin)
    return admin


@pytest.fixture(scope="function")
def admin_auth_headers(admin_user):
    """Generate valid Authorization headers for the test admin."""
    token = create_access_token(admin_user)
    return {"Authorization": f"Bearer {token}"}
