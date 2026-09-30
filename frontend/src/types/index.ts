export interface NavItem {
  label: string;
  href: string;
  path?: string;
}

export type ApplicantType =
  | 'Student'
  | 'Trainer'
  | 'Faculty'
  | 'Working Professional'
  | 'Institution Representative';

export type InterestedArea =
  | 'Technical Training'
  | 'Soft Skills'
  | 'Placement Assistance'
  | 'Become a Trainer'
  | 'Institutional Partnership';

export interface ApplicationFormData {
  applicantType: ApplicantType;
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

  // Student specific
  collegeName?: string;
  department?: string;
  yearOfStudy?: string;

  // Trainer / Professional / Faculty specific
  currentRole?: string;
  experience?: string;
  expertiseDomain?: string;

  // Institution specific
  institutionName?: string;
  contactPerson?: string;
  trainingRequirement?: string;
  numberOfStudents?: string;

  // Documents & Remarks
  resumeFile?: File | null;
  resumeFileName?: string;
  message?: string;
  agreeToTerms: boolean;
}

export interface FormErrors {
  applicantType?: string;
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
  collegeName?: string;
  department?: string;
  yearOfStudy?: string;
  currentRole?: string;
  experience?: string;
  expertiseDomain?: string;
  institutionName?: string;
  contactPerson?: string;
  trainingRequirement?: string;
  numberOfStudents?: string;
  resumeFile?: string;
  agreeToTerms?: string;
  general?: string;
}

export interface ApplicationSubmissionResponse {
  success: boolean;
  applicationId: string;
  message: string;
}
