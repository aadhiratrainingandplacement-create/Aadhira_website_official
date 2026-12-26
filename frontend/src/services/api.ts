import type { ApplicationFormData, ApplicationSubmissionResponse } from '../types';

const API_BASE = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '');

/**
 * Service layer for public API interactions.
 * Connects directly to the FastAPI backend.
 */

export const submitApplication = async (
  formData: ApplicationFormData
): Promise<ApplicationSubmissionResponse> => {
  const applicantName = formData.name?.trim();
  if (!applicantName || !formData.email?.trim() || !formData.phone?.trim()) {
    throw new Error('Required applicant details missing (Name, Email, Phone are required).');
  }

  const payload = new FormData();
  payload.append('profile_type', formData.applicantType);
  if (formData.interestCategory) {
    payload.append('interest_category', formData.interestCategory);
  }
  if (formData.interestedSubtopics && formData.interestedSubtopics.length > 0) {
    payload.append('interested_subtopics', JSON.stringify(formData.interestedSubtopics));
  }
  payload.append('interested_area', formData.interestedArea);
  payload.append('name', applicantName);
  payload.append('email', formData.email.trim());
  payload.append('phone', formData.phone.trim());

  if (formData.addressLine1) payload.append('address_line1', formData.addressLine1);
  if (formData.addressLine2) payload.append('address_line2', formData.addressLine2);
  if (formData.city) payload.append('city', formData.city);
  if (formData.state) payload.append('state', formData.state);
  if (formData.pincode) payload.append('pincode', formData.pincode);
  if (formData.country) payload.append('country', formData.country);

  if (formData.currentRole) payload.append('current_role', formData.currentRole);
  if (formData.experience) payload.append('experience', formData.experience);
  if (formData.expertiseDomain) payload.append('expertise', formData.expertiseDomain);

  if (formData.message) payload.append('additional_information', formData.message);

  if (formData.resumeFile) {
    payload.append('resume', formData.resumeFile);
  }

  try {
    const response = await fetch(`${API_BASE}/api/applications`, {
      method: 'POST',
      body: payload,
    });

    const data = await response.json();

    if (!response.ok) {
      const errorMsg =
        typeof data.detail === 'string'
          ? data.detail
          : Array.isArray(data.detail)
          ? data.detail.map((e: { msg?: string }) => e.msg).join(', ')
          : 'Failed to submit application. Please try again.';
      throw new Error(errorMsg);
    }

    return {
      success: true,
      applicationId: data.reference_id,
      message: data.message || 'Application submitted successfully.',
    };
  } catch (err: unknown) {
    if (err instanceof Error) {
      throw err;
    }
    throw new Error('Network error. Unable to reach application server.');
  }
};

export const submitContactInquiry = async (data: {
  name: string;
  email: string;
  phone: string;
  organization?: string;
  inquiryType: string;
  subCategories?: string[];
  message: string;
}): Promise<{ success: boolean; message: string; id?: number }> => {
  if (!data.name?.trim() || !data.email?.trim() || !data.phone?.trim() || !data.message?.trim()) {
    throw new Error('Please provide all mandatory contact fields.');
  }

  const response = await fetch(`${API_BASE}/api/inquiries`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: data.name.trim(),
      email: data.email.trim(),
      phone: data.phone.trim(),
      inquiry_type: data.inquiryType,
      sub_categories: data.subCategories ?? [],
      message: data.message.trim(),
    }),
  });

  let payload: { id?: number; detail?: unknown } = {};
  try {
    payload = await response.json();
  } catch {
    payload = {};
  }

  if (!response.ok) {
    const errorMsg =
      typeof payload.detail === 'string'
        ? payload.detail
        : Array.isArray(payload.detail)
        ? payload.detail.map((e: { msg?: string }) => e.msg).filter(Boolean).join(', ')
        : 'Failed to submit inquiry. Please try again.';
    throw new Error(errorMsg);
  }

  return {
    success: true,
    id: payload.id,
    message: 'Thank you for reaching out. A representative will contact you shortly.',
  };
};

// ==========================================
// PHASE 2: PUBLIC CANDIDATE AVAILABILITY
// ==========================================

export interface PublicAvailabilityVerifyResponse {
  valid: boolean;
  is_expired: boolean;
  already_responded: boolean;
  current_status: string;
  candidate_name: string;
  project_name: string;
  institution: string;
  role?: string | null;
  category?: string | null;
  domain: string;
  work_date: string;
  to_date?: string | null;
  duration_days?: number | null;
  work_time: string;
  mode: string;
  location?: string | null;
  venue?: string | null;
  requirements?: string | null;
  message: string;
}

export interface PublicAvailabilitySubmitResponse {
  success: boolean;
  availability_status: string;
  message: string;
  candidate_name: string;
  project_name: string;
  work_date: string;
  work_time: string;
}

export const verifyAvailabilityToken = async (token: string): Promise<PublicAvailabilityVerifyResponse> => {
  const res = await fetch(`${API_BASE}/api/public/availability/verify?token=${encodeURIComponent(token)}`);
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.detail || 'Invalid or expired invitation token.');
  }
  return data;
};

export const submitAvailabilityResponse = async (
  token: string,
  action: 'YES' | 'NO',
  notes?: string
): Promise<PublicAvailabilitySubmitResponse> => {
  const res = await fetch(`${API_BASE}/api/public/availability/respond`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ token, action, notes }),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.detail || 'Failed to submit availability response.');
  }
  return data;
};


// ==========================================
// REQ POST: PUBLIC REQUIREMENT RESPONSE
// ==========================================

export interface LocationCollegesInput {
  location: string;
  colleges: string[];
}

export interface PublicRequirementVerifyResponse {
  valid: boolean;
  is_closed?: boolean;
  already_responded?: boolean;
  current_status?: string;
  candidate_name?: string;
  role: string;
  no_of_days: number;
  dates: string[];
  location_colleges: LocationCollegesInput[];
  trainers_required: number;
  chosen_location?: string | null;
  chosen_college?: string | null;
  message?: string;
}

export interface PublicRequirementSubmitResponse {
  success: boolean;
  availability_status: string;
  chosen_location?: string | null;
  chosen_college?: string | null;
  candidate_name: string;
  role: string;
  message: string;
}

export const verifyRequirementToken = async (token: string): Promise<PublicRequirementVerifyResponse> => {
  const res = await fetch(`${API_BASE}/api/public/requirement/verify?token=${encodeURIComponent(token)}`);
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.detail || 'Invalid or unrecognized requirement link.');
  }
  return data;
};

export const submitRequirementResponse = async (payload: {
  token: string;
  availability: 'AVAILABLE' | 'NOT_AVAILABLE';
  location?: string;
  college?: string;
}): Promise<PublicRequirementSubmitResponse> => {
  const res = await fetch(`${API_BASE}/api/public/requirement/respond`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.detail || 'Failed to submit response.');
  }
  return data;
};

// ==========================================
// DISPLAY GALLERY: PUBLIC SLIDESHOW API
// ==========================================

export type GallerySection = 'hero' | 'mou' | 'about';

export interface PublicGalleryImage {
  id: number;
  section?: GallerySection;
  title?: string | null;
  alt_text: string;
  display_order: number;
  src: string;
}

export const resolveGalleryImageUrl = (src: string): string => {
  if (!src) return src;
  if (src.startsWith('http://') || src.startsWith('https://')) return src;
  return `${API_BASE}${src}`;
};

export const getPublicGallery = async (
  section: GallerySection = 'hero'
): Promise<PublicGalleryImage[]> => {
  const res = await fetch(`${API_BASE}/api/public/gallery?section=${encodeURIComponent(section)}`);
  if (!res.ok) {
    throw new Error('Failed to load display gallery.');
  }
  const items: PublicGalleryImage[] = await res.json();
  return items.map((item) => ({
    ...item,
    src: resolveGalleryImageUrl(item.src),
  }));
};



