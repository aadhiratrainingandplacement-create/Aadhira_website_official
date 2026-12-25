from datetime import datetime, timezone
from sqlalchemy import Column, Integer, String, Text, DateTime
from sqlalchemy.orm import relationship
from app.database import Base


class RequirementPost(Base):
    __tablename__ = "requirement_posts"

    id = Column(Integer, primary_key=True, index=True)
    role = Column(String(255), nullable=False, index=True)
    no_of_days = Column(Integer, nullable=False)
    # JSON-encoded structures
    dates = Column(Text, nullable=False)       # JSON list: ["06-10-2026", "08-10-2026", "09-10-2026"]
    colleges = Column(Text, nullable=False)    # JSON dict: {"Salem": ["Sona"], "Mettur": ["AVS"]}
    locations = Column(Text, nullable=False)   # JSON list: ["Salem", "Mettur"]
    trainers_required = Column(Integer, nullable=False, default=1)
    status = Column(String(50), nullable=False, default="ACTIVE", index=True)  # ACTIVE | CLOSED
    created_by = Column(String(255), nullable=False)  # Admin email
    created_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), nullable=False)
    closed_at = Column(DateTime(timezone=True), nullable=True)

    # Relationships
    responses = relationship(
        "RequirementResponse",
        back_populates="requirement_post",
        cascade="all, delete-orphan",
        order_by="RequirementResponse.created_at.desc()",
    )

    def __repr__(self):
        return f"<RequirementPost #{self.id}: {self.role} ({self.status})>"
