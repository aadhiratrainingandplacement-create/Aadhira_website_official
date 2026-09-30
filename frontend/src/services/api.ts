import type { ApplicationFormData, ApplicationSubmissionResponse } from '../types';

const API_BASE = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '');

/**
 * Service layer for public API interactions.
 * Connects directly to the FastAPI backend.
 */

export const submitApplication = async (
  formData: ApplicationFormData
): Promise<ApplicationSubmissionResponse> => {
  const applicantName =
    formData.name || formData.contactPerson || formData.institutionName;
  if (!applicantName || !formData.email || !formData.phone) {
    throw new Error('Required applicant details missing (Name, Email, Phone are required).');
  }

  const payload = new FormData();
  payload.append('profile_type', formData.applicantType);
  payload.append('interested_area', formData.interestedArea);
  payload.append('name', applicantName);
  payload.append('email', formData.email);
  payload.append('phone', formData.phone);

  if (formData.addressLine1) payload.append('address_line1', formData.addressLine1);
  if (formData.addressLine2) payload.append('address_line2', formData.addressLine2);
  if (formData.city) payload.append('city', formData.city);
  if (formData.state) payload.append('state', formData.state);
  if (formData.pincode) payload.append('pincode', formData.pincode);
  if (formData.country) payload.append('country', formData.country);

  if (formData.collegeName) payload.append('college', formData.collegeName);
  if (formData.department) payload.append('department', formData.department);
  if (formData.yearOfStudy) payload.append('year_of_study', formData.yearOfStudy);

  if (formData.currentRole) payload.append('current_role', formData.currentRole);
  if (formData.experience) payload.append('experience', formData.experience);
  if (formData.expertiseDomain) payload.append('expertise', formData.expertiseDomain);

  if (formData.institutionName) payload.append('institution_name', formData.institutionName);
  if (formData.contactPerson) payload.append('contact_person', formData.contactPerson);
  if (formData.trainingRequirement) payload.append('training_requirement', formData.trainingRequirement);
  if (formData.numberOfStudents) payload.append('number_of_students', formData.numberOfStudents);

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
  message: string;
}): Promise<{ success: boolean; message: string }> => {
  await new Promise((resolve) => setTimeout(resolve, 800));

  if (!data.name || !data.email || !data.message) {
    throw new Error('Please provide all mandatory contact fields.');
  }

  return {
    success: true,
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
  domain: string;
  work_date: string;
  work_time: string;
  mode: string;
  location?: string | null;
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
// PHASE 3: PUBLIC CANDIDATE INTERVIEW
// ==========================================

export interface PublicQuestionResponse {
  question_id: number;
  question_index: number;
  category: string;
  question_text: string;
  is_final_topic: boolean;
}

export interface PublicInterviewVerifyResponse {
  valid: boolean;
  is_expired: boolean;
  can_start: boolean;
  interview_status: string;
  candidate_name: string;
  project_name?: string | null;
  domain: string;
  total_questions: number;
  current_step: number;
  message: string;
  expires_at?: string | null;
}

export interface PublicInterviewSessionResponse {
  interview_id: number;
  interview_status: string;
  current_step: number;
  total_steps: number;
  is_completed: boolean;
  candidate_name: string;
  domain: string;
  current_question?: PublicQuestionResponse | null;
  answers_submitted: number;
  message?: string | null;
}

export interface PublicSubmitAnswerResponse {
  success: boolean;
  question_index: number;
  next_question_index?: number | null;
  is_completed: boolean;
  interview_status: string;
  message: string;
  next_question?: PublicQuestionResponse | null;
}

export const verifyInterviewToken = async (token: string): Promise<PublicInterviewVerifyResponse> => {
  const res = await fetch(`${API_BASE}/api/public/interview/verify?token=${encodeURIComponent(token)}`);
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.detail || 'Invalid or expired interview token.');
  }
  return data;
};

export const startInterviewSession = async (token: string): Promise<PublicInterviewSessionResponse> => {
  const res = await fetch(`${API_BASE}/api/public/interview/start`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ token }),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.detail || 'Failed to start interview session.');
  }
  return data;
};

export const getInterviewSession = async (token: string): Promise<PublicInterviewSessionResponse> => {
  const res = await fetch(`${API_BASE}/api/public/interview/session?token=${encodeURIComponent(token)}`);
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.detail || 'Failed to retrieve interview session.');
  }
  return data;
};

export const submitInterviewAnswer = async (
  token: string,
  questionId: number,
  answerText: string,
  durationSeconds?: number
): Promise<PublicSubmitAnswerResponse> => {
  const res = await fetch(`${API_BASE}/api/public/interview/answer`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      token,
      question_id: questionId,
      answer_text: answerText,
      duration_seconds: durationSeconds,
    }),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.detail || 'Failed to submit interview answer.');
  }
  return data;
};

export const submitInterviewAudioAnswer = async (
  token: string,
  questionId: number,
  audioBlob: Blob,
  filename: string = 'recording.webm',
  durationSeconds?: number
): Promise<PublicSubmitAnswerResponse> => {
  const formData = new FormData();
  formData.append('token', token);
  formData.append('question_id', questionId.toString());
  formData.append('audio_file', audioBlob, filename);
  if (durationSeconds !== undefined) {
    formData.append('duration_seconds', durationSeconds.toString());
  }

  const res = await fetch(`${API_BASE}/api/public/interview/answer/audio`, {
    method: 'POST',
    body: formData,
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.detail || 'Failed to submit audio answer.');
  }
  return data;
};

