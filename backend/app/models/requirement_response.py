from datetime import datetime, timezone
from sqlalchemy import Column, Integer, String, DateTime, ForeignKey
from sqlalchemy.orm import relationship
from app.database import Base


class RequirementResponse(Base):
    __tablename__ = "requirement_responses"

    id = Column(Integer, primary_key=True, index=True)
    requirement_post_id = Column(
        Integer,
        ForeignKey("requirement_posts.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    application_id = Column(
        Integer,
        ForeignKey("applications.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )

    # Unique secure response token (generated via generate_secure_token)
    response_token = Column(String(128), unique=True, index=True, nullable=False)

    # Lifecycle status: PENDING | AVAILABLE | NOT_AVAILABLE
    availability_status = Column(String(50), default="PENDING", index=True, nullable=False)

    # Structured response choices (selected by candidate from the post's defined lists)
    chosen_location = Column(String(255), nullable=True)
    chosen_college = Column(String(255), nullable=True)

    email_sent_at = Column(DateTime(timezone=True), nullable=True)
    responded_at = Column(DateTime(timezone=True), nullable=True)
    created_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), nullable=False)

    # Relationships
    requirement_post = relationship("RequirementPost", back_populates="responses")
    application = relationship("Application")

    def __repr__(self):
        return f"<RequirementResponse #{self.id}: Post #{self.requirement_post_id} -> App #{self.application_id} ({self.availability_status})>"
