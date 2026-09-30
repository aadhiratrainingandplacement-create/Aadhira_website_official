from datetime import datetime, timezone
from sqlalchemy import Column, Integer, String, Text, LargeBinary, DateTime
from sqlalchemy.orm import relationship
from app.database import Base


class Application(Base):
    __tablename__ = "applications"

    id = Column(Integer, primary_key=True, index=True)
    reference_id = Column(String(64), unique=True, index=True, nullable=False)
    profile_type = Column(String(64), nullable=False, index=True)
    interested_area = Column(String(128), nullable=False, index=True)

    # Applicant identity
    name = Column(String(255), nullable=False, index=True)
    email = Column(String(255), nullable=False, index=True)
    phone = Column(String(50), nullable=False, index=True)

    # Location & Address
    address_line1 = Column(String(255), nullable=True)
    address_line2 = Column(String(255), nullable=True)
    city = Column(String(100), nullable=True, index=True)
    state = Column(String(100), nullable=True, index=True)
    pincode = Column(String(20), nullable=True)
    country = Column(String(100), default="India", nullable=True)

    # Student-specific fields
    college = Column(String(255), nullable=True)
    department = Column(String(255), nullable=True)
    year_of_study = Column(String(50), nullable=True)

    # Trainer / Professional-specific fields
    current_role = Column(String(255), nullable=True)
    experience = Column(String(100), nullable=True)
    expertise = Column(String(255), nullable=True)

    # Institution-specific fields
    institution_name = Column(String(255), nullable=True)
    contact_person = Column(String(255), nullable=True)
    training_requirement = Column(Text, nullable=True)
    number_of_students = Column(String(100), nullable=True)

    # General message / details
    additional_information = Column(Text, nullable=True)

    # Resume binary storage (stored directly in PostgreSQL as BYTEA)
    resume_filename = Column(String(255), nullable=True)
    resume_content = Column(LargeBinary, nullable=True)
    resume_content_type = Column(String(100), nullable=True)
    resume_size = Column(Integer, nullable=True)

    # Workflow & Admin management
    status = Column(String(50), default="NEW", index=True, nullable=False)
    admin_notes = Column(Text, nullable=True)

    # Timestamps
    created_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), nullable=False, index=True)
    updated_at = Column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        onupdate=lambda: datetime.now(timezone.utc),
        nullable=False
    )

    # Normalized Phase Relationships
    invitations = relationship("CandidateInvitation", back_populates="application", cascade="all, delete-orphan")
    interviews = relationship("Interview", back_populates="application", cascade="all, delete-orphan")
    allocations = relationship("ProjectAllocation", back_populates="application", cascade="all, delete-orphan")

    def __repr__(self):
        return f"<Application {self.reference_id} - {self.name}>"
