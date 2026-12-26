from datetime import datetime
from typing import List, Literal, Optional
from pydantic import BaseModel, ConfigDict, EmailStr, Field

InquiryStatus = Literal["New", "Contacted", "Resolved"]


class ContactInquiryCreate(BaseModel):
    name: str = Field(..., min_length=1, max_length=200)
    email: EmailStr
    phone: str = Field(..., min_length=6, max_length=50)
    inquiry_type: str = Field(..., min_length=1, max_length=120)
    sub_categories: List[str] = Field(default_factory=list)
    message: str = Field(..., min_length=1, max_length=5000)


class ContactInquiryUpdate(BaseModel):
    status: InquiryStatus


class ContactInquiryResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    email: str
    phone: str
    inquiry_type: str
    sub_categories: List[str] = Field(default_factory=list)
    message: str
    status: str
    created_at: datetime
    updated_at: datetime


class ContactInquiryListResponse(BaseModel):
    items: List[ContactInquiryResponse]
    total: int
    new_count: int
