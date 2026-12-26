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
  interest_category?: string | null;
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
  availability_status?: string;
  created_at: string;
  updated_at: string;
}

export interface ApplicationDetail {
  id: number;
  reference_id: string;
  profile_type: string;
  interest_category?: string | null;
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
  availability_status?: string;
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

  total_invitations: number;
  available_count: number;
  not_available_count: number;
  no_response_count: number;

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
    role?: string;
    category?: string;
    search?: string;
  } = {}): Promise<ApplicationListResponse> => {
    const query = new URLSearchParams();
    if (params.page) query.set('page', params.page.toString());
    if (params.pageSize) query.set('page_size', params.pageSize.toString());
    if (params.profileType && params.profileType !== 'all') query.set('profile_type', params.profileType);
    if (params.status && params.status !== 'all') query.set('status', params.status);
    if (params.role && params.role.trim() && params.role !== 'all') query.set('role', params.role.trim());
    if (params.category && params.category.trim() && params.category !== 'all') query.set('category', params.category.trim());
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

};

export interface Project {
  id: number;
  name: string;
  institution: string;
  role?: string | null;
  category?: string | null;
  domain: string;
  work_date: string;
  to_date?: string | null;
  duration_days?: number | null;
  work_time: string;
  start_time?: string | null;
  end_time?: string | null;
  mode: string;
  location?: string | null;
  venue?: string | null;
  trainers_required: number;
  requirements?: string | null;
  admin_notes?: string | null;
  status: string;
  created_at: string;
  updated_at: string;
}

export interface ProjectCreatePayload {
  name: string;
  institution: string;
  role?: string;
  category?: string;
  domain: string;
  work_date: string;
  to_date?: string;
  duration_days?: number;
  work_time?: string;
  start_time?: string;
  end_time?: string;
  mode: string;
  location?: string;
  venue?: string;
  trainers_required?: number;
  requirements?: string;
  admin_notes?: string;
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
  subject: string;
  email_body: string;
  project_summary: Record<string, any>;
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
  application_id: number;
  project_id: number;
  candidate_name: string;
  candidate_email: string;
  candidate_phone: string;
  candidate_city?: string | null;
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
  location: string;
  venue?: string | null;
  availability_status: string;
  invitation_status: string;
  invitation_sent_at: string;
  availability_responded_at?: string | null;
  availability_notes?: string | null;
  token_expires_at?: string | null;
  availability_yes_url?: string | null;
  availability_no_url?: string | null;
  email_sent_successfully: boolean;
  email_delivery_message?: string | null;
}

export interface InvitationListResponse {
  items: CandidateInvitationResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}


// ==========================================
// REQ POST ADMIN TYPES & API
// ==========================================

export interface LocationCollegesInput {
  location: string;
  colleges: string[];
}

export interface RequirementPostListItem {
  id: number;
  role: string;
  no_of_days: number;
  dates: string[];
  location_colleges: LocationCollegesInput[];
  trainers_required: number;
  status: 'ACTIVE' | 'CLOSED';
  created_by: string;
  created_at: string;
  closed_at?: string | null;
  total_matched: number;
  available_count: number;
  not_available_count: number;
  pending_count: number;
}

export interface RequirementPostCreatePayload {
  role: string;
  no_of_days: number;
  dates: string[];
  location_colleges: LocationCollegesInput[];
  trainers_required: number;
}

export interface RequirementPostCreateResponse extends RequirementPostListItem {
  matched_count: number;
  emailed_count: number;
  message: string;
}

export interface CandidateSummary {
  id: number;
  name: string;
  email: string;
  phone?: string | null;
  current_role?: string | null;
  expertise?: string | null;
  responded_at?: string | null;
}

export interface CollegeBreakdown {
  name: string;
  available_count: number;
  candidates: CandidateSummary[];
}

export interface LocationBreakdown {
  name: string;
  available_count: number;
  colleges: CollegeBreakdown[];
}

export interface RequirementPostBreakdown {
  id: number;
  role: string;
  status: string;
  trainers_required: number;
  no_of_days: number;
  dates: string[];
  location_colleges: LocationCollegesInput[];
  created_by: string;
  created_at: string;
  closed_at?: string | null;
  total_matched: number;
  available_count: number;
  not_available_count: number;
  pending_count: number;
  locations_breakdown: LocationBreakdown[];
}

export const getRequirementPosts = async (): Promise<RequirementPostListItem[]> => {
  const res = await authFetch('/api/admin/requirement-posts');
  if (!res.ok) {
    const errorMsg = await parseError(res, 'Failed to fetch requirement posts.');
    throw new Error(errorMsg);
  }
  return res.json();
};

export const createRequirementPost = async (payload: RequirementPostCreatePayload): Promise<RequirementPostCreateResponse> => {
  const res = await authFetch('/api/admin/requirement-posts', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const errorMsg = await parseError(res, 'Failed to create requirement post.');
    throw new Error(errorMsg);
  }
  return res.json();
};

export const closeRequirementPost = async (id: number): Promise<RequirementPostListItem> => {
  const res = await authFetch(`/api/admin/requirement-posts/${id}/close`, {
    method: 'PATCH',
  });
  if (!res.ok) {
    const errorMsg = await parseError(res, 'Failed to close requirement post.');
    throw new Error(errorMsg);
  }
  return res.json();
};

export const getRequirementBreakdown = async (id: number): Promise<RequirementPostBreakdown> => {
  const res = await authFetch(`/api/admin/requirement-posts/${id}/breakdown`);
  if (!res.ok) {
    const errorMsg = await parseError(res, 'Failed to fetch requirement breakdown.');
    throw new Error(errorMsg);
  }
  return res.json();
};

export const downloadDatabaseBackup = async (): Promise<{ filename: string; downloadedAt: string }> => {
  const res = await authFetch('/api/admin/dashboard/export-excel');
  if (!res.ok) {
    const errorMsg = await parseError(res, 'Failed to export database backup.');
    throw new Error(errorMsg);
  }

  const disposition = res.headers.get('Content-Disposition') || '';
  const match = disposition.match(/filename="([^"]+)"/i);
  const filename = match ? match[1] : `aadhira_db_backup_${new Date().toISOString().slice(0, 10)}.xlsx`;

  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);

  const downloadedAt = new Date().toISOString();
  localStorage.setItem('aadhira_last_backup_at', downloadedAt);
  return { filename, downloadedAt };
};

export const downloadFullBackupZip = async (): Promise<{ filename: string; downloadedAt: string }> => {
  const res = await authFetch('/api/admin/dashboard/export-backup-zip');
  if (!res.ok) {
    const errorMsg = await parseError(res, 'Failed to export full backup archive.');
    throw new Error(errorMsg);
  }

  const disposition = res.headers.get('Content-Disposition') || '';
  const match = disposition.match(/filename="([^"]+)"/i);
  const filename = match ? match[1] : `aadhira_full_backup_${new Date().toISOString().slice(0, 10)}.zip`;

  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);

  const downloadedAt = new Date().toISOString();
  localStorage.setItem('aadhira_last_backup_at', downloadedAt);
  return { filename, downloadedAt };
};

export interface OldRecordsPreview {
  older_than_days: number;
  cutoff_date: string;
  applications_count: number;
  invitations_count: number;
  responses_count: number;
  freed_mb: number;
}

export interface DeleteOldRecordsResult {
  older_than_days: number;
  cutoff_date: string;
  deleted_applications: number;
  deleted_invitations: number;
  deleted_responses: number;
  freed_mb: number;
}

export const previewOldRecords = async (olderThanDays: number): Promise<OldRecordsPreview> => {
  const res = await authFetch(`/api/admin/dashboard/old-records/count?older_than_days=${olderThanDays}`);
  if (!res.ok) {
    const errorMsg = await parseError(res, 'Failed to check old records.');
    throw new Error(errorMsg);
  }
  return res.json();
};

export const deleteOldRecords = async (olderThanDays: number): Promise<DeleteOldRecordsResult> => {
  const res = await authFetch(`/api/admin/dashboard/old-records?older_than_days=${olderThanDays}`, {
    method: 'DELETE',
  });
  if (!res.ok) {
    const errorMsg = await parseError(res, 'Failed to delete old records.');
    throw new Error(errorMsg);
  }
  return res.json();
};

// ==========================================
// DISPLAY GALLERY ADMIN TYPES & API
// ==========================================

export type GallerySection = 'hero' | 'mou' | 'about';

export interface AdminGalleryImage {
  id: number;
  section: GallerySection;
  title?: string | null;
  alt_text: string;
  display_order: number;
  is_active: boolean;
  source_type: 'upload' | 'url';
  src: string;
  content_type?: string | null;
  file_size?: number | null;
  created_at: string;
  updated_at: string;
}

const resolveAdminGallerySrc = (src: string): string => {
  if (!src) return src;
  if (src.startsWith('http://') || src.startsWith('https://')) return src;
  return `${API_BASE}${src}`;
};

export const getAdminGallery = async (section?: GallerySection): Promise<AdminGalleryImage[]> => {
  const query = section ? `?section=${encodeURIComponent(section)}` : '';
  const res = await authFetch(`/api/admin/gallery${query}`);
  if (!res.ok) {
    const errorMsg = await parseError(res, 'Failed to load display gallery images.');
    throw new Error(errorMsg);
  }
  const items: AdminGalleryImage[] = await res.json();
  return items.map((item) => ({ ...item, src: resolveAdminGallerySrc(item.src) }));
};

export const uploadGalleryImage = async (payload: {
  alt_text: string;
  section?: GallerySection;
  title?: string;
  is_active?: boolean;
  file?: File;
  image_url?: string;
}): Promise<AdminGalleryImage> => {
  const formData = new FormData();
  formData.append('alt_text', payload.alt_text);
  formData.append('section', payload.section ?? 'hero');
  if (payload.title && payload.title.trim()) {
    formData.append('title', payload.title.trim());
  }
  formData.append('is_active', String(payload.is_active ?? true));
  if (payload.file) {
    formData.append('file', payload.file);
  } else if (payload.image_url) {
    formData.append('image_url', payload.image_url.trim());
  }

  const res = await authFetch('/api/admin/gallery', {
    method: 'POST',
    body: formData,
  });
  if (!res.ok) {
    const errorMsg = await parseError(res, 'Failed to add gallery image.');
    throw new Error(errorMsg);
  }
  const item: AdminGalleryImage = await res.json();
  return { ...item, src: resolveAdminGallerySrc(item.src) };
};

export const updateGalleryImage = async (
  id: number,
  payload: { title?: string; alt_text?: string; is_active?: boolean; display_order?: number }
): Promise<AdminGalleryImage> => {
  const res = await authFetch(`/api/admin/gallery/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const errorMsg = await parseError(res, 'Failed to update gallery image.');
    throw new Error(errorMsg);
  }
  const item: AdminGalleryImage = await res.json();
  return { ...item, src: resolveAdminGallerySrc(item.src) };
};

export const reorderGalleryImages = async (
  orderedIds: number[],
  section?: GallerySection
): Promise<AdminGalleryImage[]> => {
  const query = section ? `?section=${encodeURIComponent(section)}` : '';
  const res = await authFetch(`/api/admin/gallery/reorder${query}`, {
    method: 'POST',
    body: JSON.stringify({ ordered_ids: orderedIds }),
  });
  if (!res.ok) {
    const errorMsg = await parseError(res, 'Failed to reorder gallery images.');
    throw new Error(errorMsg);
  }
  const items: AdminGalleryImage[] = await res.json();
  return items.map((item) => ({ ...item, src: resolveAdminGallerySrc(item.src) }));
};

export const deleteGalleryImage = async (id: number): Promise<void> => {
  const res = await authFetch(`/api/admin/gallery/${id}`, {
    method: 'DELETE',
  });
  if (!res.ok) {
    const errorMsg = await parseError(res, 'Failed to delete gallery image.');
    throw new Error(errorMsg);
  }
};

// ==========================================
// CONTACT INQUIRIES
// ==========================================

export type InquiryStatus = 'New' | 'Contacted' | 'Resolved';

export interface ContactInquiryItem {
  id: number;
  name: string;
  email: string;
  phone: string;
  inquiry_type: string;
  sub_categories: string[];
  message: string;
  status: InquiryStatus;
  created_at: string;
  updated_at: string;
}

export interface ContactInquiryListResponse {
  items: ContactInquiryItem[];
  total: number;
  new_count: number;
}

export const getInquiries = async (params: {
  inquiryType?: string;
  subCategory?: string;
  status?: string;
  search?: string;
} = {}): Promise<ContactInquiryListResponse> => {
  const query = new URLSearchParams();
  if (params.inquiryType && params.inquiryType !== 'all') {
    query.set('inquiry_type', params.inquiryType);
  }
  if (params.subCategory && params.subCategory !== 'all') {
    query.set('sub_category', params.subCategory);
  }
  if (params.status && params.status !== 'all') {
    query.set('status', params.status);
  }
  if (params.search && params.search.trim()) {
    query.set('search', params.search.trim());
  }

  const suffix = query.toString() ? `?${query.toString()}` : '';
  const res = await authFetch(`/api/admin/inquiries${suffix}`);
  if (!res.ok) {
    const errorMsg = await parseError(res, 'Failed to load inquiries.');
    throw new Error(errorMsg);
  }
  return res.json();
};

export const updateInquiryStatus = async (
  id: number,
  status: InquiryStatus
): Promise<ContactInquiryItem> => {
  const res = await authFetch(`/api/admin/inquiries/${id}`, {
    method: 'PATCH',
    body: JSON.stringify({ status }),
  });
  if (!res.ok) {
    const errorMsg = await parseError(res, 'Failed to update inquiry status.');
    throw new Error(errorMsg);
  }
  return res.json();
};

export const deleteInquiry = async (id: number): Promise<void> => {
  const res = await authFetch(`/api/admin/inquiries/${id}`, {
    method: 'DELETE',
  });
  if (!res.ok) {
    const errorMsg = await parseError(res, 'Failed to delete inquiry.');
    throw new Error(errorMsg);
  }
};




