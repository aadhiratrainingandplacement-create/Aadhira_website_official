from datetime import datetime, timezone
from sqlalchemy import Column, Integer, String, Text, DateTime, ForeignKey, UniqueConstraint
from sqlalchemy.orm import relationship
from app.database import Base


class ProjectAllocation(Base):
    __tablename__ = "project_allocations"
    __table_args__ = (
        UniqueConstraint("project_id", "application_id", name="uq_project_application_allocation"),
    )

    id = Column(Integer, primary_key=True, index=True)
    project_id = Column(Integer, ForeignKey("projects.id", ondelete="CASCADE"), nullable=False, index=True)
    application_id = Column(Integer, ForeignKey("applications.id", ondelete="CASCADE"), nullable=False, index=True)
    interview_id = Column(Integer, ForeignKey("interviews.id", ondelete="SET NULL"), nullable=True, index=True)

    # Work status lifecycle: NOT_ASSIGNED, SELECTED, WORKING, COMPLETED, REJECTED
    work_status = Column(String(50), default="SELECTED", index=True, nullable=False)
    allocated_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), nullable=False)
    allocated_by = Column(String(255), nullable=True)  # Admin username or email who selected the candidate
    admin_notes = Column(Text, nullable=True)

    # Attendance lifecycle: PENDING, PRESENT, ABSENT
    attendance_status = Column(String(50), default="PENDING", server_default="PENDING", index=True, nullable=False)

    # Work Execution & Attendance Timestamps & Audit
    started_at = Column(DateTime(timezone=True), nullable=True)
    started_by = Column(String(255), nullable=True)  # Admin email who started work
    completed_at = Column(DateTime(timezone=True), nullable=True)
    completed_by = Column(String(255), nullable=True)  # Admin email who completed work
    completion_notes = Column(Text, nullable=True)

    # Selection Notification state
    notification_status = Column(String(50), default="PENDING", nullable=True)  # PENDING, SENT, FAILED
    notification_sent_at = Column(DateTime(timezone=True), nullable=True)

    created_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), nullable=False)
    updated_at = Column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        onupdate=lambda: datetime.now(timezone.utc),
        nullable=False,
    )

    project = relationship("Project", back_populates="allocations")
    application = relationship("Application", back_populates="allocations")
    interview = relationship("Interview")

    def __repr__(self):
        return f"<ProjectAllocation {self.id}: App #{self.application_id} -> Project #{self.project_id} ({self.work_status})>"

