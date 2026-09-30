export interface AdminUser {
  id: number;
  email: string;
  role: string;
  is_active: boolean;
  created_at: string;
}

export interface ApplicationListItem {
  id: number;
  reference_id: string;
  profile_type: string;
  interested_area: string;
  name: string;
  email: string;
  phone: string;
  city?: string | null;
  state?: string | null;
  status: string;
  has_resume: boolean;
  resume_filename?: string | null;
  resume_size?: number | null;
  interview_status?: string;
  availability_status?: string;
  work_status?: string;
  latest_score?: number | null;
  created_at: string;
  updated_at: string;
}

export interface ApplicationDetail {
  id: number;
  reference_id: string;
  profile_type: string;
  interested_area: string;
  name: string;
  email: string;
  phone: string;

  // Location & Address
  address_line1?: string | null;
  address_line2?: string | null;
  city?: string | null;
  state?: string | null;
  pincode?: string | null;
  country?: string | null;

  college?: string | null;
  department?: string | null;
  year_of_study?: string | null;

  current_role?: string | null;
  experience?: string | null;
  expertise?: string | null;

  institution_name?: string | null;
  contact_person?: string | null;
  training_requirement?: string | null;
  number_of_students?: string | null;

  additional_information?: string | null;

  has_resume: boolean;
  resume_filename?: string | null;
  resume_content_type?: string | null;
  resume_size?: number | null;

  status: string;
  admin_notes?: string | null;
  interview_status?: string;
  availability_status?: string;
  work_status?: string;
  latest_score?: number | null;
  created_at: string;
  updated_at: string;
}

export interface ApplicationListResponse {
  items: ApplicationListItem[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface DashboardStats {
  total_applications: number;
  new_applications: number;
  under_review_applications: number;
  shortlisted_applications: number;
  rejected_applications: number;
  accepted_applications: number;

  interview_invited: number;
  interview_attended: number;
  interview_evaluated: number;

  available_count: number;
  not_available_count: number;
  no_response_count: number;

  ranked_count: number;
  selected_count: number;
  working_count: number;
  completed_count: number;
  rejected_work_count: number;

  profile_counts: Record<string, number>;
  recent_applications: ApplicationListItem[];
}

const TOKEN_KEY = 'aadhira_admin_token';
const API_BASE = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '');

export const getStoredToken = (): string | null => {
  return localStorage.getItem(TOKEN_KEY);
};

export const setStoredToken = (token: string): void => {
  localStorage.setItem(TOKEN_KEY, token);
};

export const removeStoredToken = (): void => {
  localStorage.removeItem(TOKEN_KEY);
};

/**
 * Normalizes error responses from the backend (including FastAPI validation arrays,
 * HTTPException detail objects/strings, and generic exceptions) into clean, human-readable strings.
 */
export const extractErrorMessage = (data: unknown, fallbackMessage = 'An unexpected error occurred.'): string => {
  if (!data) return fallbackMessage;
  if (typeof data === 'string') return data;
  if (data instanceof Error) return data.message;
  if (typeof data === 'object') {
    const obj = data as Record<string, unknown>;
    if (typeof obj.detail === 'string') {
      return obj.detail;
    }
    if (Array.isArray(obj.detail)) {
      // FastAPI / Pydantic validation error array: [{ loc: ["body", "field"], msg: "..." }]
      const messages = obj.detail
        .map((item: unknown) => {
          if (typeof item === 'string') return item;
          if (typeof item === 'object' && item !== null) {
            const errItem = item as { loc?: (string | number)[]; msg?: string; message?: string };
            const field = errItem.loc ? errItem.loc.filter((l) => l !== 'body').join('.') : '';
            const msg = errItem.msg || errItem.message || 'Invalid input';
            return field ? `${field}: ${msg}` : msg;
          }
          return String(item);
        })
        .filter(Boolean);
      return messages.length > 0 ? messages.join('; ') : fallbackMessage;
    }
    if (typeof obj.message === 'string') {
      return obj.message;
    }
    if (typeof obj.error === 'string') {
      return obj.error;
    }
  }
  return fallbackMessage;
};

export const parseError = async (res: Response, fallback: string): Promise<string> => {
  try {
    const data = await res.json();
    return extractErrorMessage(data, fallback);
  } catch {
    return fallback;
  }
};

const authFetch = async (url: string, options: RequestInit = {}): Promise<Response> => {
  const token = getStoredToken();
  const headers = new Headers(options.headers || {});

  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  if (!headers.has('Content-Type') && !(options.body instanceof FormData)) {
    headers.set('Content-Type', 'application/json');
  }

  const fullUrl = url.startsWith('http') ? url : `${API_BASE}${url}`;
  const response = await fetch(fullUrl, {
    ...options,
    headers,
  });

  if (response.status === 401) {
    // If unauthorized, clear token
    removeStoredToken();
  }

  return response;
};

export const adminApi = {
  login: async (email: string, password: string): Promise<{ token: string; admin: AdminUser }> => {
    const res = await fetch(`${API_BASE}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });

    if (!res.ok) {
      const errorMsg = await parseError(res, 'Authentication failed.');
      throw new Error(errorMsg);
    }

    const data = await res.json();
    setStoredToken(data.access_token);
    return { token: data.access_token, admin: data.admin };
  },

  logout: async (): Promise<void> => {
    try {
      await authFetch('/api/auth/logout', { method: 'POST' });
    } finally {
      removeStoredToken();
    }
  },

  getMe: async (): Promise<AdminUser> => {
    const res = await authFetch('/api/auth/me');
    if (!res.ok) {
      const errorMsg = await parseError(res, 'Unauthorized');
      throw new Error(errorMsg);
    }
    return res.json();
  },

  getDashboardStats: async (): Promise<DashboardStats> => {
    const res = await authFetch('/api/admin/dashboard');
    if (!res.ok) {
      const errorMsg = await parseError(res, 'Failed to fetch dashboard stats.');
      throw new Error(errorMsg);
    }
    return res.json();
  },

  getApplications: async (params: {
    page?: number;
    pageSize?: number;
    profileType?: string;
    status?: string;
    search?: string;
  } = {}): Promise<ApplicationListResponse> => {
    const query = new URLSearchParams();
    if (params.page) query.set('page', params.page.toString());
    if (params.pageSize) query.set('page_size', params.pageSize.toString());
    if (params.profileType && params.profileType !== 'all') query.set('profile_type', params.profileType);
    if (params.status && params.status !== 'all') query.set('status', params.status);
    if (params.search && params.search.trim()) query.set('search', params.search.trim());

    const res = await authFetch(`/api/admin/applications?${query.toString()}`);
    if (!res.ok) {
      const errorMsg = await parseError(res, 'Failed to fetch applications.');
      throw new Error(errorMsg);
    }
    return res.json();
  },

  getApplicationDetail: async (id: number): Promise<ApplicationDetail> => {
    const res = await authFetch(`/api/admin/applications/${id}`);
    if (!res.ok) {
      const errorMsg = await parseError(res, 'Failed to fetch application details.');
      throw new Error(errorMsg);
    }
    return res.json();
  },

  updateApplication: async (
    id: number,
    update: { status?: string; admin_notes?: string }
  ): Promise<ApplicationDetail> => {
    const res = await authFetch(`/api/admin/applications/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(update),
    });

    if (!res.ok) {
      const errorMsg = await parseError(res, 'Failed to update application.');
      throw new Error(errorMsg);
    }
    return res.json();
  },

  downloadResume: async (id: number, filename: string): Promise<void> => {
    const res = await authFetch(`/api/admin/applications/${id}/resume`);
    if (!res.ok) {
      throw new Error('Failed to download resume file.');
    }

    const blob = await res.blob();
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename || 'resume.pdf';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(url);
  },

  // ==========================================
  // PHASE 2: PROJECTS & WORK OPPORTUNITIES
  // ==========================================

  getProjects: async (params: {
    page?: number;
    pageSize?: number;
    search?: string;
    domain?: string;
  } = {}): Promise<ProjectListResponse> => {
    const query = new URLSearchParams();
    if (params.page) query.set('page', params.page.toString());
    if (params.pageSize) query.set('page_size', params.pageSize.toString());
    if (params.search && params.search.trim()) query.set('search', params.search.trim());
    if (params.domain && params.domain.trim()) query.set('domain', params.domain.trim());

    const res = await authFetch(`/api/admin/projects?${query.toString()}`);
    if (!res.ok) {
      const errorMsg = await parseError(res, 'Failed to fetch projects.');
      throw new Error(errorMsg);
    }
    return res.json();
  },

  createProject: async (payload: ProjectCreatePayload): Promise<Project> => {
    const res = await authFetch('/api/admin/projects', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      const errorMsg = await parseError(res, 'Failed to create project.');
      throw new Error(errorMsg);
    }
    return res.json();
  },

  // ==========================================
  // PHASE 2: INVITATIONS & AVAILABILITY
  // ==========================================

  previewInvitation: async (payload: InvitationPreviewPayload): Promise<InvitationPreviewResponse> => {
    const appId = payload.application_id ?? payload.candidate_id;
    const bodyPayload = {
      application_id: appId,
      candidate_id: appId,
      project_id: payload.project_id,
      project_data: payload.project_data,
    };
    const res = await authFetch('/api/admin/invitations/preview', {
      method: 'POST',
      body: JSON.stringify(bodyPayload),
    });
    if (!res.ok) {
      const errorMsg = await parseError(res, 'Failed to generate invitation preview.');
      throw new Error(errorMsg);
    }
    return res.json();
  },

  createInvitation: async (payload: CreateInvitationPayload): Promise<CandidateInvitationResponse> => {
    const appId = payload.application_id ?? payload.candidate_id;
    const bodyPayload = {
      application_id: appId,
      candidate_id: appId,
      project_id: payload.project_id,
      project_data: payload.project_data,
      expires_in_days: payload.expires_in_days ?? 7,
    };
    const res = await authFetch('/api/admin/invitations', {
      method: 'POST',
      body: JSON.stringify(bodyPayload),
    });
    if (!res.ok) {
      const errorMsg = await parseError(res, 'Failed to send invitation.');
      throw new Error(errorMsg);
    }
    return res.json();
  },

  getInvitations: async (params: {
    page?: number;
    pageSize?: number;
    availabilityStatus?: string;
    invitationStatus?: string;
    search?: string;
  } = {}): Promise<InvitationListResponse> => {
    const query = new URLSearchParams();
    if (params.page) query.set('page', params.page.toString());
    if (params.pageSize) query.set('page_size', params.pageSize.toString());
    if (params.availabilityStatus && params.availabilityStatus !== 'all') {
      query.set('availability_status', params.availabilityStatus);
    }
    if (params.invitationStatus && params.invitationStatus !== 'all') {
      query.set('invitation_status', params.invitationStatus);
    }
    if (params.search && params.search.trim()) {
      query.set('search', params.search.trim());
    }

    const res = await authFetch(`/api/admin/invitations?${query.toString()}`);
    if (!res.ok) {
      const errorMsg = await parseError(res, 'Failed to fetch invitations.');
      throw new Error(errorMsg);
    }
    return res.json();
  },

  resendInvitation: async (invitationId: number): Promise<CandidateInvitationResponse> => {
    const res = await authFetch(`/api/admin/invitations/${invitationId}/resend`, {
      method: 'POST',
    });
    if (!res.ok) {
      const errorMsg = await parseError(res, 'Failed to resend invitation.');
      throw new Error(errorMsg);
    }
    return res.json();
  },

  // ==========================================
  // PHASE 3: INTERVIEW SESSIONS (ADMIN)
  // ==========================================

  getInterviews: async (params: {
    page?: number;
    pageSize?: number;
    status?: string;
    search?: string;
  } = {}): Promise<AdminInterviewListResponse> => {
    const query = new URLSearchParams();
    if (params.page) query.set('page', params.page.toString());
    if (params.pageSize) query.set('page_size', params.pageSize.toString());
    if (params.status && params.status !== 'all') query.set('status', params.status);
    if (params.search && params.search.trim()) query.set('search', params.search.trim());

    const res = await authFetch(`/api/admin/interviews?${query.toString()}`);
    if (!res.ok) {
      const errorMsg = await parseError(res, 'Failed to fetch interview sessions.');
      throw new Error(errorMsg);
    }
    return res.json();
  },

  getInterviewDetail: async (interviewId: number): Promise<AdminInterviewDetailResponse> => {
    const res = await authFetch(`/api/admin/interviews/${interviewId}`);
    if (!res.ok) {
      const errorMsg = await parseError(res, 'Failed to fetch interview details.');
      throw new Error(errorMsg);
    }
    return res.json();
  },

  // ==========================================
  // PHASE 6: CANDIDATE RANKING & EVALUATION
  // ==========================================

  getRankings: async (params: RankingFilterParams = {}): Promise<CandidateRankingListResponse> => {
    const query = new URLSearchParams();
    if (params.page) query.set('page', params.page.toString());
    if (params.pageSize) query.set('page_size', params.pageSize.toString());
    if (params.domain && params.domain !== 'all') query.set('domain', params.domain);
    if (params.applicationStatus && params.applicationStatus !== 'all') query.set('application_status', params.applicationStatus);
    if (params.availabilityStatus && params.availabilityStatus !== 'all') query.set('availability_status', params.availabilityStatus);
    if (params.interviewStatus && params.interviewStatus !== 'all') query.set('interview_status', params.interviewStatus);
    if (params.evaluationStatus && params.evaluationStatus !== 'all') query.set('evaluation_status', params.evaluationStatus);
    if (params.minScore !== undefined && params.minScore !== null) query.set('min_score', params.minScore.toString());
    if (params.maxScore !== undefined && params.maxScore !== null) query.set('max_score', params.maxScore.toString());
    if (params.search && params.search.trim()) query.set('search', params.search.trim());
    if (params.projectId) query.set('project_id', params.projectId.toString());
    if (params.onlyEvaluated) query.set('only_evaluated', 'true');

    const res = await authFetch(`/api/admin/rankings?${query.toString()}`);
    if (!res.ok) {
      const errorMsg = await parseError(res, 'Failed to fetch candidate rankings.');
      throw new Error(errorMsg);
    }
    return res.json();
  },

  // ==========================================
  // PHASE 7: CANDIDATE SELECTION & ALLOCATION
  // ==========================================

  checkCandidateEligibility: async (
    projectId: number,
    candidateId: number
  ): Promise<CandidateSelectionEligibilityResponse> => {
    const res = await authFetch(
      `/api/admin/projects/${projectId}/candidates/${candidateId}/eligibility`
    );
    if (!res.ok) {
      const errorMsg = await parseError(res, 'Failed to verify eligibility.');
      throw new Error(errorMsg);
    }
    return res.json();
  },

  selectCandidate: async (
    projectId: number,
    candidateId: number,
    adminNotes?: string
  ): Promise<ProjectAllocationResponse> => {
    const res = await authFetch(
      `/api/admin/projects/${projectId}/candidates/${candidateId}/select`,
      {
        method: 'POST',
        body: JSON.stringify({ admin_notes: adminNotes }),
      }
    );
    if (!res.ok) {
      const errorMsg = await parseError(res, 'Failed to select candidate.');
      throw new Error(errorMsg);
    }
    return res.json();
  },

  rejectCandidate: async (
    projectId: number,
    candidateId: number,
    reason?: string
  ): Promise<{
    success: boolean;
    application_id: number;
    project_id: number;
    candidate_name: string;
    candidate_email: string;
    work_status: string;
    application_status: string;
    reason?: string;
    email_sent_successfully: boolean;
    email_delivery_message?: string;
    message: string;
  }> => {
    const res = await authFetch('/api/admin/allocations/reject', {
      method: 'POST',
      body: JSON.stringify({
        project_id: projectId,
        candidate_id: candidateId,
        application_id: candidateId,
        reason: reason?.trim() || undefined,
      }),
    });
    if (!res.ok) {
      const errorMsg = await parseError(res, 'Failed to reject candidate.');
      throw new Error(errorMsg);
    }
    return res.json();
  },

  getProjectCapacity: async (projectId: number): Promise<ProjectCapacitySummary> => {
    const res = await authFetch(`/api/admin/projects/${projectId}/capacity`);
    if (!res.ok) {
      const errorMsg = await parseError(res, 'Failed to fetch project capacity.');
      throw new Error(errorMsg);
    }
    return res.json();
  },

  getAllocations: async (params: {
    projectId?: number;
    workStatus?: string;
    search?: string;
    page?: number;
    pageSize?: number;
  } = {}): Promise<ProjectAllocationListResponse> => {
    const query = new URLSearchParams();
    if (params.page) query.set('page', params.page.toString());
    if (params.pageSize) query.set('page_size', params.pageSize.toString());
    if (params.projectId) query.set('project_id', params.projectId.toString());
    if (params.workStatus && params.workStatus !== 'all') query.set('work_status', params.workStatus);
    if (params.search && params.search.trim()) query.set('search', params.search.trim());

    const res = await authFetch(`/api/admin/allocations?${query.toString()}`);
    if (!res.ok) {
      const errorMsg = await parseError(res, 'Failed to fetch allocations.');
      throw new Error(errorMsg);
    }
    return res.json();
  },

  getAllocationDetail: async (allocationId: number): Promise<ProjectAllocationResponse> => {
    const res = await authFetch(`/api/admin/allocations/${allocationId}`);
    if (!res.ok) {
      const errorMsg = await parseError(res, 'Failed to fetch allocation detail.');
      throw new Error(errorMsg);
    }
    return res.json();
  },

  resendSelectionEmail: async (allocationId: number): Promise<ProjectAllocationResponse> => {
    const res = await authFetch(`/api/admin/allocations/${allocationId}/resend-email`, {
      method: 'POST',
    });
    if (!res.ok) {
      const errorMsg = await parseError(res, 'Failed to resend selection email.');
      throw new Error(errorMsg);
    }
    return res.json();
  },

  // ==========================================
  // PHASE 8: WORK EXECUTION & ATTENDANCE
  // ==========================================

  startWork: async (
    allocationId: number,
    payload?: { admin_notes?: string }
  ): Promise<ProjectAllocationResponse> => {
    const res = await authFetch(`/api/admin/allocations/${allocationId}/start`, {
      method: 'POST',
      body: JSON.stringify(payload || {}),
    });
    if (!res.ok) {
      const errorMsg = await parseError(res, 'Failed to start work.');
      throw new Error(errorMsg);
    }
    return res.json();
  },

  recordAttendance: async (
    allocationId: number,
    payload: { attendance_status: string; admin_notes?: string }
  ): Promise<ProjectAllocationResponse> => {
    const res = await authFetch(`/api/admin/allocations/${allocationId}/attendance`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      const errorMsg = await parseError(res, 'Failed to record attendance.');
      throw new Error(errorMsg);
    }
    return res.json();
  },

  completeWork: async (
    allocationId: number,
    payload?: { completion_notes?: string }
  ): Promise<ProjectAllocationResponse> => {
    const res = await authFetch(`/api/admin/allocations/${allocationId}/complete`, {
      method: 'POST',
      body: JSON.stringify(payload || {}),
    });
    if (!res.ok) {
      const errorMsg = await parseError(res, 'Failed to complete work.');
      throw new Error(errorMsg);
    }
    return res.json();
  },

  getProjectWorkers: async (projectId: number): Promise<ProjectWorkersResponse> => {
    const res = await authFetch(`/api/admin/projects/${projectId}/workers`);
    if (!res.ok) {
      const errorMsg = await parseError(res, 'Failed to fetch project workers.');
      throw new Error(errorMsg);
    }
    return res.json();
  },
};


export interface Project {
  id: number;
  name: string;
  institution: string;
  domain: string;
  work_date: string;
  work_time: string;
  end_time?: string | null;
  mode: string;
  location?: string | null;
  trainers_required: number;
  requirements?: string | null;
  notes?: string | null;
  status: string;
  created_at: string;
  updated_at: string;
}

export interface ProjectCreatePayload {
  name: string;
  institution: string;
  domain: string;
  work_date: string;
  work_time: string;
  end_time?: string;
  mode: string;
  location?: string;
  trainers_required?: number;
  requirements?: string;
  notes?: string;
}

export interface ProjectListResponse {
  items: Project[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface InvitationPreviewPayload {
  candidate_id?: number;
  application_id?: number;
  project_id?: number;
  project_data?: ProjectCreatePayload;
}

export interface InvitationPreviewResponse {
  candidate_id: number;
  candidate_name: string;
  candidate_email: string;
  candidate_phone: string;
  candidate_domain?: string | null;
  candidate_location?: string | null;
  candidate_status: string;

  project_name: string;
  institution: string;
  domain: string;
  work_date: string;
  work_time: string;
  mode: string;
  location?: string | null;
  requirements?: string | null;

  email_subject: string;
  email_body: string;
  availability_yes_url: string;
  availability_no_url: string;
  interview_link: string;
}

export interface CreateInvitationPayload {
  candidate_id?: number;
  application_id?: number;
  project_id?: number;
  project_data?: ProjectCreatePayload;
  expires_in_days?: number;
}

export interface CandidateInvitationResponse {
  id: number;
  candidate_id: number;
  project_id: number;
  invitation_status: string;
  availability_status: string;
  work_status: string;
  sent_at?: string | null;
  token_expires_at?: string | null;
  availability_responded_at?: string | null;
  availability_notes?: string | null;

  candidate_name: string;
  candidate_email: string;
  candidate_phone: string;
  project_name: string;
  institution: string;
  domain: string;
  work_date: string;
  work_time: string;
  mode: string;
  location?: string | null;
  requirements?: string | null;

  email_sent_successfully: boolean;
  email_notice?: string | null;
  created_at: string;
  updated_at: string;
}

export interface InvitationListResponse {
  items: CandidateInvitationResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface AdminInterviewAnswerEvaluationItem {
  technical_knowledge: number;
  accuracy: number;
  problem_solving: number;
  communication: number;
  teaching_ability: number;
  topic_explanation: number;
  total_score: number;
  feedback?: string | null;
  strengths?: string[] | null;
  improvements?: string[] | null;
  evaluation_status: string;
  evaluation_provider?: string | null;
  evaluation_model?: string | null;
  prompt_version?: string | null;
}

export interface AdminInterviewQuestionItem {
  question_id: number;
  question_index: number;
  category: string;
  question_text: string;
  difficulty?: string | null;
  expected_topics?: string[] | null;
  reasoning_summary?: string | null;
  has_audio?: boolean;
  audio_storage_key?: string | null;
  audio_mime_type?: string | null;
  transcript?: string | null;
  transcript_status?: string | null;
  answer_text?: string | null;
  answered_at?: string | null;
  duration_seconds?: number | null;
  evaluation?: AdminInterviewAnswerEvaluationItem | null;
}

export interface AdminInterviewOverallEvaluation {
  technical_knowledge: number;
  accuracy: number;
  problem_solving: number;
  communication: number;
  teaching_ability: number;
  topic_explanation: number;
  total_score: number;
  evaluation_status: string;
  evaluation_summary?: string | null;
  strengths?: string[] | null;
  improvements?: string[] | null;
  evaluation_provider?: string | null;
  evaluation_model?: string | null;
  prompt_version?: string | null;
  evaluated_at?: string | null;
}

export interface AdminInterviewDetailResponse {
  id: number;
  invitation_id?: number | null;
  application_id: number;
  project_id?: number | null;

  candidate_name: string;
  candidate_email: string;
  candidate_phone: string;
  project_name?: string | null;
  domain: string;

  interview_status: string;
  current_step: number;
  total_steps: number;

  stt_status?: string;
  evaluation_status?: string;

  ai_provider?: string | null;
  ai_model?: string | null;
  prompt_version?: string | null;

  total_score?: number | null;
  technical_knowledge_score?: number | null;
  accuracy_score?: number | null;
  problem_solving_score?: number | null;
  communication_score?: number | null;
  teaching_ability_score?: number | null;
  topic_explanation_score?: number | null;

  started_at?: string | null;
  completed_at?: string | null;
  created_at: string;
  updated_at: string;

  questions: AdminInterviewQuestionItem[];
  overall_evaluation?: AdminInterviewOverallEvaluation | null;
  evaluation_notice?: string | null;
  audio_notice?: string | null;
}

export interface AdminInterviewListItem {
  id: number;
  invitation_id?: number | null;
  application_id: number;
  candidate_name: string;
  candidate_email: string;
  project_name?: string | null;
  domain: string;
  interview_status: string;
  stt_status?: string;
  evaluation_status?: string;
  total_score?: number | null;
  current_step: number;
  total_steps: number;
  started_at?: string | null;
  completed_at?: string | null;
  created_at: string;
}

export interface AdminInterviewListResponse {
  items: AdminInterviewListItem[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

// ==========================================
// PHASE 6: CANDIDATE RANKING INTERFACES
// ==========================================

export interface CandidateRankingItem {
  rank?: number | null;
  candidate_id: number;
  application_id: number;
  reference_id: string;
  candidate_name: string;
  candidate_email: string;
  candidate_phone: string;
  domain: string;
  project_id?: number | null;
  project_name?: string | null;
  institution?: string | null;
  application_status: string;
  availability_status?: string | null;
  invitation_id?: number | null;
  interview_id?: number | null;
  interview_status: string;
  stt_status?: string | null;
  evaluation_status?: string | null;
  is_rankable: boolean;
  overall_score?: number | null;
  technical_knowledge_score?: number | null;
  accuracy_score?: number | null;
  problem_solving_score?: number | null;
  communication_score?: number | null;
  teaching_ability_score?: number | null;
  topic_explanation_score?: number | null;
  evaluation_summary?: string | null;
  has_audio?: boolean;
  has_transcript?: boolean;
  interview_completed_at?: string | null;
  created_at: string;

  // Phase 7: Selection & Allocation metadata
  work_status?: string;
  is_selected?: boolean;
  allocation_id?: number | null;
  selected_at?: string | null;
  selected_by?: string | null;
  is_eligible_for_selection?: boolean;
  ineligibility_reasons?: string[];
}

export interface CandidateRankingListResponse {
  items: CandidateRankingItem[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
  total_evaluated: number;
  average_score?: number | null;
  highest_score?: number | null;
  lowest_score?: number | null;
}

export interface RankingFilterParams {
  page?: number;
  pageSize?: number;
  domain?: string;
  applicationStatus?: string;
  availabilityStatus?: string;
  interviewStatus?: string;
  evaluationStatus?: string;
  minScore?: number;
  maxScore?: number;
  search?: string;
  projectId?: number;
  onlyEvaluated?: boolean;
}

// ==========================================
// PHASE 7: CANDIDATE SELECTION INTERFACES
// ==========================================

export interface CandidateSelectionEligibilityResponse {
  eligible: boolean;
  candidate_id: number;
  project_id: number;
  candidate_name: string;
  candidate_email: string;
  project_name: string;
  institution: string;
  domain: string;
  work_date: string;
  work_time: string;
  mode: string;
  location: string;
  availability_status?: string | null;
  interview_status: string;
  evaluation_status?: string | null;
  overall_score?: number | null;
  is_already_selected: boolean;
  is_capacity_reached: boolean;
  has_schedule_conflict: boolean;
  conflict_project_name?: string | null;
  reasons: string[];
}

export interface ProjectCapacitySummary {
  project_id: number;
  project_name: string;
  institution: string;
  domain: string;
  work_date: string;
  work_time: string;
  mode: string;
  location: string;
  trainers_required: number;
  allocated_count: number;
  available_slots: number;
  is_full: boolean;
}

export interface ProjectAllocationResponse {
  id: number;
  project_id: number;
  application_id: number;
  interview_id?: number | null;
  work_status: string;
  allocated_at: string;
  allocated_by?: string | null;
  admin_notes?: string | null;

  // Phase 8: Attendance & Work Execution
  attendance_status: string;
  started_at?: string | null;
  started_by?: string | null;
  completed_at?: string | null;
  completed_by?: string | null;
  completion_notes?: string | null;

  notification_status?: string | null;
  notification_sent_at?: string | null;
  candidate_name?: string | null;
  candidate_email?: string | null;
  candidate_phone?: string | null;
  project_name?: string | null;
  institution?: string | null;
  domain?: string | null;
  work_date?: string | null;
  work_time?: string | null;
  mode?: string | null;
  location?: string | null;
  email_sent_successfully: boolean;
  email_delivery_message?: string | null;
}

export interface ProjectAllocationListResponse {
  items: ProjectAllocationResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface ProjectWorkerMetrics {
  trainers_required: number;
  selected_count: number;
  working_count: number;
  present_count: number;
  absent_count: number;
  completed_count: number;
  remaining_slots: number;
}

export interface ProjectWorkersResponse {
  project: ProjectCapacitySummary;
  metrics: ProjectWorkerMetrics;
  workers: ProjectAllocationResponse[];
}



