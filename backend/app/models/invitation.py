from datetime import datetime, timezone
from sqlalchemy import Column, Integer, String, Text, DateTime, ForeignKey
from sqlalchemy.orm import relationship
from app.database import Base


class CandidateInvitation(Base):
    __tablename__ = "candidate_invitations"

    id = Column(Integer, primary_key=True, index=True)
    application_id = Column(Integer, ForeignKey("applications.id", ondelete="CASCADE"), nullable=False, index=True)
    project_id = Column(Integer, ForeignKey("projects.id", ondelete="CASCADE"), nullable=False, index=True)

    # Secure tokens for availability response and interview link
    availability_token = Column(String(128), unique=True, index=True, nullable=False)
    interview_token = Column(String(128), unique=True, index=True, nullable=False)

    # Availability lifecycle: PENDING, AVAILABLE, NOT_AVAILABLE, NO_RESPONSE
    availability_status = Column(String(50), default="PENDING", index=True, nullable=False)
    availability_responded_at = Column(DateTime(timezone=True), nullable=True)
    availability_notes = Column(Text, nullable=True)

    # Invitation lifecycle status: CREATED, SENT, RESPONDED, EXPIRED
    invitation_status = Column(String(50), default="SENT", index=True, nullable=False)

    # Interview lifecycle status: NOT_INVITED, INVITED, ATTENDED, NO_SHOW, EVALUATED
    interview_status = Column(String(50), default="INVITED", index=True, nullable=False)

    token_expires_at = Column(DateTime(timezone=True), nullable=True)
    invitation_sent_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), nullable=False)
    created_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), nullable=False)
    updated_at = Column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        onupdate=lambda: datetime.now(timezone.utc),
        nullable=False,
    )

    # Relationships
    application = relationship("Application", back_populates="invitations")
    project = relationship("Project", back_populates="invitations")
    interviews = relationship("Interview", back_populates="invitation", cascade="all, delete-orphan")

    def __repr__(self):
        return f"<CandidateInvitation {self.id}: App #{self.application_id} -> Project #{self.project_id} ({self.availability_status})>"
