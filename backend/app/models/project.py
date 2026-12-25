from datetime import datetime, timezone
from sqlalchemy import Column, Integer, String, Text, DateTime
from sqlalchemy.orm import relationship
from app.database import Base


class Project(Base):
    __tablename__ = "projects"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(255), nullable=False, index=True)
    institution = Column(String(255), nullable=False, index=True)
    role = Column(String(150), nullable=True)
    category = Column(String(100), nullable=True, index=True)
    domain = Column(String(128), nullable=False, index=True)
    work_date = Column(String(100), nullable=False)
    to_date = Column(String(100), nullable=True)
    duration_days = Column(Integer, nullable=True)
    work_time = Column(String(100), nullable=False)
    start_time = Column(String(50), nullable=True)
    end_time = Column(String(50), nullable=True)
    mode = Column(String(50), nullable=False, default="OFFLINE")  # ONLINE / OFFLINE
    location = Column(String(255), nullable=False)
    venue = Column(String(255), nullable=True)
    trainers_required = Column(Integer, default=1, nullable=True)
    requirements = Column(Text, nullable=True)
    admin_notes = Column(Text, nullable=True)
    status = Column(String(50), nullable=False, default="ACTIVE", index=True)  # ACTIVE, COMPLETED, CANCELLED

    created_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), nullable=False)
    updated_at = Column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        onupdate=lambda: datetime.now(timezone.utc),
        nullable=False,
    )

    invitations = relationship("CandidateInvitation", back_populates="project", cascade="all, delete-orphan")

    def __repr__(self):
        return f"<Project {self.id}: {self.name} at {self.institution}>"
