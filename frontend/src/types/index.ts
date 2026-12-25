export interface NavItem {
  label: string;
  href: string;
  path?: string;
}

export type ApplicantType =
  | 'Trainer'
  | 'Faculty'
  | 'Working Professional'
  | 'Freelancer'
  | 'Available for Job';

export type InterestedArea = string;

export interface ApplicationFormData {
  applicantType: ApplicantType;
  interestCategory: string;
  interestedSubtopics: string[];
  interestedArea: InterestedArea;

  // Common Contact Fields
  name: string;
  email: string;
  phone: string;

  // Location & Address Fields
  addressLine1: string;
  addressLine2?: string;
  city: string;
  state: string;
  pincode: string;
  country: string;

  // Professional Profile (for all 5 profile types)
  currentRole?: string;
  experience?: string;
  expertiseDomain?: string;

  // Documents & Remarks
  resumeFile?: File | null;
  resumeFileName?: string;
  message?: string;
  agreeToTerms: boolean;
}

export interface FormErrors {
  applicantType?: string;
  interestCategory?: string;
  interestedArea?: string;
  name?: string;
  email?: string;
  phone?: string;
  addressLine1?: string;
  addressLine2?: string;
  city?: string;
  state?: string;
  pincode?: string;
  country?: string;
  currentRole?: string;
  experience?: string;
  expertiseDomain?: string;
  resumeFile?: string;
  agreeToTerms?: string;
  general?: string;
}

export interface ApplicationSubmissionResponse {
  success: boolean;
  applicationId: string;
  message: string;
}
