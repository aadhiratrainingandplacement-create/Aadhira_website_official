import React, { useState } from 'react';
import {
  UploadCloud,
  FileCheck,
  AlertCircle,
  CheckCircle2,
  Lock,
  ArrowRight,
  ArrowLeft,
  RotateCcw,
} from 'lucide-react';
import { StepIndicator } from '../components/StepIndicator';
import { Button } from '../components/Button';
import {
  APPLICANT_TYPES,
  INTERESTED_AREAS,
  YEARS_OF_STUDY,
} from '../data/siteData';
import type { ApplicationFormData, FormErrors, ApplicantType, InterestedArea } from '../types';
import { submitApplication } from '../services/api';

const STEP_TITLES = [
  'Profile Type',
  'Contact Info',
  'Background',
  'Documents',
  'Review & Submit',
];

const initialFormData: ApplicationFormData = {
  applicantType: 'Student',
  interestedArea: 'Technical Training',
  name: '',
  email: '',
  phone: '',
  addressLine1: '',
  addressLine2: '',
  city: '',
  state: '',
  pincode: '',
  country: 'India',
  collegeName: '',
  department: '',
  yearOfStudy: '3rd Year',
  currentRole: '',
  experience: '0 - 2 Years',
  expertiseDomain: '',
  institutionName: '',
  contactPerson: '',
  trainingRequirement: '',
  numberOfStudents: '',
  resumeFile: null,
  resumeFileName: '',
  message: '',
  agreeToTerms: false,
};

interface ApplicationGatewayProps {
  isStandalonePage?: boolean;
}

export const ApplicationGateway: React.FC<ApplicationGatewayProps> = ({
  isStandalonePage = false,
}) => {
  const [currentStep, setCurrentStep] = useState(1);
  const [formData, setFormData] = useState<ApplicationFormData>(initialFormData);
  const [errors, setErrors] = useState<FormErrors>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submissionResult, setSubmissionResult] = useState<{
    success: boolean;
    applicationId: string;
    message: string;
  } | null>(null);

  const validateStep = (step: number): boolean => {
    const newErrors: FormErrors = {};

    if (step === 1) {
      if (!formData.applicantType) {
        newErrors.applicantType = 'Please select your applicant type.';
      }
      if (!formData.interestedArea) {
        newErrors.interestedArea = 'Please select your area of interest.';
      }
    }

    if (step === 2) {
      const isInst = formData.applicantType === 'Institution Representative';

      if (isInst) {
        if (!formData.institutionName?.trim()) {
          newErrors.institutionName = 'Institution name is required.';
        }
        if (!formData.contactPerson?.trim()) {
          newErrors.contactPerson = 'Contact person name is required.';
        }
      } else {
        if (!formData.name.trim()) {
          newErrors.name = 'Full name is required.';
        } else if (formData.name.trim().length < 2) {
          newErrors.name = 'Please enter a valid full name.';
        }
      }

      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!formData.email.trim()) {
        newErrors.email = 'Email address is required.';
      } else if (!emailRegex.test(formData.email.trim())) {
        newErrors.email = 'Please enter a valid email address.';
      }

      const phoneClean = formData.phone.replace(/[\s\-()+]/g, '');
      if (!formData.phone.trim()) {
        newErrors.phone = 'Phone number is required.';
      } else if (phoneClean.length < 10) {
        newErrors.phone = 'Please enter a valid phone number (at least 10 digits).';
      }

      // Location & Address validation
      if (!formData.addressLine1?.trim()) {
        newErrors.addressLine1 = 'Address Line 1 is required.';
      }

      if (!formData.city?.trim()) {
        newErrors.city = 'City is required.';
      }

      if (!formData.state?.trim()) {
        newErrors.state = 'State is required.';
      }

      if (!formData.pincode?.trim()) {
        newErrors.pincode = 'Pincode is required.';
      } else if (formData.country?.trim().toLowerCase() === 'india') {
        const pinClean = formData.pincode.replace(/\s+/g, '');
        if (!/^[1-9][0-9]{5}$/.test(pinClean)) {
          newErrors.pincode = 'Please enter a valid 6-digit Indian PIN code.';
        }
      }

      if (!formData.country?.trim()) {
        newErrors.country = 'Country is required.';
      }
    }

    if (step === 3) {
      if (formData.applicantType === 'Student') {
        if (!formData.collegeName?.trim()) {
          newErrors.collegeName = 'College / University name is required.';
        }
        if (!formData.department?.trim()) {
          newErrors.department = 'Department / Branch is required (e.g. CSE, ECE, Mech).';
        }
      } else if (formData.applicantType === 'Trainer') {
        if (!formData.currentRole?.trim()) {
          newErrors.currentRole = 'Current role is required.';
        }
        if (!formData.expertiseDomain?.trim()) {
          newErrors.expertiseDomain = 'Primary training expertise is required.';
        }
      } else if (formData.applicantType === 'Institution Representative') {
        if (!formData.trainingRequirement?.trim()) {
          newErrors.trainingRequirement = 'Please describe your training requirement.';
        }
      }
    }

    if (step === 4) {
      // Resume is required for trainers and recommended for students
      if (formData.applicantType === 'Trainer' && !formData.resumeFile) {
        newErrors.resumeFile = 'Resume / Profile document is required for trainers.';
      }
    }

    if (step === 5) {
      if (!formData.agreeToTerms) {
        newErrors.agreeToTerms = 'You must confirm the submission accuracy.';
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleNext = () => {
    if (validateStep(currentStep)) {
      setErrors({});
      setCurrentStep((prev) => Math.min(prev + 1, 5));
    }
  };

  const handleBack = () => {
    setErrors({});
    setCurrentStep((prev) => Math.max(prev - 1, 1));
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const allowedExtensions = ['.pdf', '.doc', '.docx'];
    const fileExt = '.' + file.name.split('.').pop()?.toLowerCase();
    if (!allowedExtensions.includes(fileExt)) {
      setErrors((prev) => ({
        ...prev,
        resumeFile: 'Only PDF and Word documents (.pdf, .doc, .docx) are allowed.',
      }));
      return;
    }

    const maxSize = 10 * 1024 * 1024;
    if (file.size > maxSize) {
      setErrors((prev) => ({
        ...prev,
        resumeFile: 'File size must be 10 MB or less.',
      }));
      return;
    }

    setFormData((prev) => ({
      ...prev,
      resumeFile: file,
      resumeFileName: file.name,
    }));
    setErrors((prev) => ({ ...prev, resumeFile: undefined }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateStep(5)) return;

    setIsSubmitting(true);
    try {
      const res = await submitApplication(formData);
      setSubmissionResult(res);
    } catch (err: unknown) {
      const errorMessage =
        err instanceof Error
          ? err.message
          : 'Failed to submit application. Please try again.';
      setErrors((prev) => ({ ...prev, general: errorMessage }));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleReset = () => {
    setFormData(initialFormData);
    setCurrentStep(1);
    setErrors({});
    setSubmissionResult(null);
  };

  return (
    <section
      className={`${
        isStandalonePage ? 'py-12 lg:py-20' : 'py-20 lg:py-28'
      } bg-white`}
      id="apply-gateway"
    >
      <div className="max-w-5xl mx-auto px-6">
        {!isStandalonePage && (
          <div className="text-center max-w-2xl mx-auto mb-14">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-surface-leaf border border-border-neutral mb-3">
              <span className="text-xs font-bold tracking-widest text-brand-forest uppercase">
                APPLICATION PORTAL
              </span>
            </div>
            <h2 className="font-display text-3xl sm:text-4xl font-extrabold text-on-surface tracking-tight">
              Application &amp; Registration Gateway
            </h2>
            <p className="text-sm sm:text-base text-muted-text mt-2 leading-relaxed">
              Register for upcoming training programs, placement assistance, trainer
              onboarding, or college institutional partnerships.
            </p>
          </div>
        )}

        {/* Application Form Container */}
        <div className="rounded-2xl bg-white border border-border-neutral shadow-card overflow-hidden">
          {submissionResult?.success ? (
            <div className="p-8 sm:p-14 text-center space-y-6">
              <div className="w-16 h-16 rounded-full bg-surface-leaf border border-brand-leaf/30 flex items-center justify-center text-brand-forest mx-auto">
                <CheckCircle2 className="w-10 h-10 text-brand-leaf" />
              </div>

              <div className="max-w-md mx-auto space-y-2">
                <h3 className="font-display text-2xl sm:text-3xl font-bold text-on-surface">
                  Application Received
                </h3>
                <p className="text-sm text-muted-text leading-relaxed">
                  {submissionResult.message}
                </p>
              </div>

              <div className="p-4 rounded-xl bg-surface-subtle border border-border-neutral max-w-sm mx-auto">
                <div className="text-xs text-muted-text">Application Reference ID</div>
                <div className="text-lg font-mono font-bold text-brand-forest mt-1">
                  {submissionResult.applicationId}
                </div>
              </div>

              <div className="pt-4 flex justify-center">
                <Button
                  variant="outline"
                  onClick={handleReset}
                  leftIcon={<RotateCcw className="w-4 h-4" />}
                >
                  Submit Another Application
                </Button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit}>
              <StepIndicator
                currentStep={currentStep}
                totalSteps={5}
                stepTitles={STEP_TITLES}
                onStepClick={(step) => {
                  if (step < currentStep) setCurrentStep(step);
                }}
              />

              <div className="p-6 sm:p-10 space-y-8">
                {/* STEP 1: Applicant Profile & Interested Area */}
                {currentStep === 1 && (
                  <div className="space-y-6">
                    <div className="flex items-center gap-2 pb-2 border-b border-border-neutral">
                      <span className="text-xs font-bold text-brand-forest bg-surface-leaf px-2.5 py-0.5 rounded">
                        STEP 01
                      </span>
                      <h3 className="text-sm font-bold text-on-surface uppercase tracking-wider font-display">
                        Select Your Profile &amp; Interest
                      </h3>
                    </div>

                    <div className="space-y-5">
                      <div>
                        <label className="block text-xs font-semibold text-on-surface-variant mb-2">
                          I am applying as a: *
                        </label>
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                          {APPLICANT_TYPES.map((type) => {
                            const isSelected = formData.applicantType === type;
                            return (
                              <button
                                key={type}
                                type="button"
                                onClick={() =>
                                  setFormData({
                                    ...formData,
                                    applicantType: type as ApplicantType,
                                  })
                                }
                                className={`p-3.5 rounded-xl border text-left transition-all ${
                                  isSelected
                                    ? 'bg-surface-leaf border-brand-forest text-brand-forest font-bold ring-1 ring-brand-forest'
                                    : 'border-border-neutral hover:bg-surface-subtle text-on-surface'
                                }`}
                              >
                                <span className="text-xs sm:text-sm block">{type}</span>
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-on-surface-variant mb-2">
                          Primary Area of Interest: *
                        </label>
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                          {INTERESTED_AREAS.map((area) => {
                            const isSelected = formData.interestedArea === area;
                            return (
                              <button
                                key={area}
                                type="button"
                                onClick={() =>
                                  setFormData({
                                    ...formData,
                                    interestedArea: area as InterestedArea,
                                  })
                                }
                                className={`p-3.5 rounded-xl border text-left transition-all ${
                                  isSelected
                                    ? 'bg-surface-leaf border-brand-forest text-brand-forest font-bold ring-1 ring-brand-forest'
                                    : 'border-border-neutral hover:bg-surface-subtle text-on-surface'
                                }`}
                              >
                                <span className="text-xs sm:text-sm block">{area}</span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* STEP 2: Contact Details */}
                {currentStep === 2 && (
                  <div className="space-y-6">
                    <div className="flex items-center gap-2 pb-2 border-b border-border-neutral">
                      <span className="text-xs font-bold text-brand-forest bg-surface-leaf px-2.5 py-0.5 rounded">
                        STEP 02
                      </span>
                      <h3 className="text-sm font-bold text-on-surface uppercase tracking-wider font-display">
                        Contact Information
                      </h3>
                    </div>

                    {formData.applicantType === 'Institution Representative' ? (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                        <div>
                          <label className="block text-xs font-semibold text-on-surface-variant mb-1.5">
                            Institution / College Name *
                          </label>
                          <input
                            type="text"
                            value={formData.institutionName || ''}
                            onChange={(e) =>
                              setFormData({ ...formData, institutionName: e.target.value })
                            }
                            className={`w-full text-xs sm:text-sm px-3.5 py-2.5 rounded-lg border ${
                              errors.institutionName ? 'border-red-500' : 'border-border-neutral'
                            } focus:border-brand-forest outline-none`}
                            placeholder="e.g. Government Engineering College"
                          />
                          {errors.institutionName && (
                            <p className="mt-1 text-xs text-red-600">{errors.institutionName}</p>
                          )}
                        </div>

                        <div>
                          <label className="block text-xs font-semibold text-on-surface-variant mb-1.5">
                            Contact Person Name &amp; Title *
                          </label>
                          <input
                            type="text"
                            value={formData.contactPerson || ''}
                            onChange={(e) =>
                              setFormData({ ...formData, contactPerson: e.target.value })
                            }
                            className={`w-full text-xs sm:text-sm px-3.5 py-2.5 rounded-lg border ${
                              errors.contactPerson ? 'border-red-500' : 'border-border-neutral'
                            } focus:border-brand-forest outline-none`}
                            placeholder="e.g. Dr. K. Raman (Placement Officer)"
                          />
                          {errors.contactPerson && (
                            <p className="mt-1 text-xs text-red-600">{errors.contactPerson}</p>
                          )}
                        </div>
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
                        <div>
                          <label className="block text-xs font-semibold text-on-surface-variant mb-1.5">
                            Full Name *
                          </label>
                          <input
                            type="text"
                            value={formData.name}
                            onChange={(e) =>
                              setFormData({ ...formData, name: e.target.value })
                            }
                            className={`w-full text-xs sm:text-sm px-3.5 py-2.5 rounded-lg border ${
                              errors.name ? 'border-red-500' : 'border-border-neutral'
                            } focus:border-brand-forest outline-none`}
                            placeholder="e.g. Anand Sharma"
                          />
                          {errors.name && (
                            <p className="mt-1 text-xs text-red-600">{errors.name}</p>
                          )}
                        </div>

                        <div>
                          <label className="block text-xs font-semibold text-on-surface-variant mb-1.5">
                            Primary Email *
                          </label>
                          <input
                            type="email"
                            value={formData.email}
                            onChange={(e) =>
                              setFormData({ ...formData, email: e.target.value })
                            }
                            className={`w-full text-xs sm:text-sm px-3.5 py-2.5 rounded-lg border ${
                              errors.email ? 'border-red-500' : 'border-border-neutral'
                            } focus:border-brand-forest outline-none`}
                            placeholder="name@domain.com"
                          />
                          {errors.email && (
                            <p className="mt-1 text-xs text-red-600">{errors.email}</p>
                          )}
                        </div>

                        <div>
                          <label className="block text-xs font-semibold text-on-surface-variant mb-1.5">
                            Phone / WhatsApp *
                          </label>
                          <input
                            type="tel"
                            value={formData.phone}
                            onChange={(e) =>
                              setFormData({ ...formData, phone: e.target.value })
                            }
                            className={`w-full text-xs sm:text-sm px-3.5 py-2.5 rounded-lg border ${
                              errors.phone ? 'border-red-500' : 'border-border-neutral'
                            } focus:border-brand-forest outline-none`}
                            placeholder="+91 98765 43210"
                          />
                          {errors.phone && (
                            <p className="mt-1 text-xs text-red-600">{errors.phone}</p>
                          )}
                        </div>
                      </div>
                    )}

                    {formData.applicantType === 'Institution Representative' && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                        <div>
                          <label className="block text-xs font-semibold text-on-surface-variant mb-1.5">
                            Official Email *
                          </label>
                          <input
                            type="email"
                            value={formData.email}
                            onChange={(e) =>
                              setFormData({ ...formData, email: e.target.value })
                            }
                            className={`w-full text-xs sm:text-sm px-3.5 py-2.5 rounded-lg border ${
                              errors.email ? 'border-red-500' : 'border-border-neutral'
                            } focus:border-brand-forest outline-none`}
                            placeholder="placement@college.edu"
                          />
                          {errors.email && (
                            <p className="mt-1 text-xs text-red-600">{errors.email}</p>
                          )}
                        </div>

                        <div>
                          <label className="block text-xs font-semibold text-on-surface-variant mb-1.5">
                            Contact Phone *
                          </label>
                          <input
                            type="tel"
                            value={formData.phone}
                            onChange={(e) =>
                              setFormData({ ...formData, phone: e.target.value })
                            }
                            className={`w-full text-xs sm:text-sm px-3.5 py-2.5 rounded-lg border ${
                              errors.phone ? 'border-red-500' : 'border-border-neutral'
                            } focus:border-brand-forest outline-none`}
                            placeholder="+91 98765 43210"
                          />
                          {errors.phone && (
                            <p className="mt-1 text-xs text-red-600">{errors.phone}</p>
                          )}
                        </div>
                      </div>
                    )}

                    {/* Location & Address Section */}
                    <div className="pt-5 border-t border-border-neutral">
                      <div className="flex items-center gap-2 mb-4">
                        <span className="text-xs font-bold text-brand-forest uppercase tracking-wider font-display">
                          Location &amp; Address
                        </span>
                      </div>

                      <div className="space-y-4">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                          <div>
                            <label className="block text-xs font-semibold text-on-surface-variant mb-1.5">
                              Address Line 1 *
                            </label>
                            <input
                              type="text"
                              value={formData.addressLine1}
                              onChange={(e) =>
                                setFormData({ ...formData, addressLine1: e.target.value })
                              }
                              className={`w-full text-xs sm:text-sm px-3.5 py-2.5 rounded-lg border ${
                                errors.addressLine1 ? 'border-red-500' : 'border-border-neutral'
                              } focus:border-brand-forest outline-none`}
                              placeholder="Door / Flat No., Street, Area"
                            />
                            {errors.addressLine1 && (
                              <p className="mt-1 text-xs text-red-600">{errors.addressLine1}</p>
                            )}
                          </div>

                          <div>
                            <label className="block text-xs font-semibold text-on-surface-variant mb-1.5">
                              Address Line 2 (Optional)
                            </label>
                            <input
                              type="text"
                              value={formData.addressLine2 || ''}
                              onChange={(e) =>
                                setFormData({ ...formData, addressLine2: e.target.value })
                              }
                              className="w-full text-xs sm:text-sm px-3.5 py-2.5 rounded-lg border border-border-neutral focus:border-brand-forest outline-none"
                              placeholder="Landmark, Apartment, Suite"
                            />
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                          <div>
                            <label className="block text-xs font-semibold text-on-surface-variant mb-1.5">
                              City *
                            </label>
                            <input
                              type="text"
                              value={formData.city}
                              onChange={(e) =>
                                setFormData({ ...formData, city: e.target.value })
                              }
                              className={`w-full text-xs sm:text-sm px-3.5 py-2.5 rounded-lg border ${
                                errors.city ? 'border-red-500' : 'border-border-neutral'
                              } focus:border-brand-forest outline-none`}
                              placeholder="e.g. Chennai"
                            />
                            {errors.city && (
                              <p className="mt-1 text-xs text-red-600">{errors.city}</p>
                            )}
                          </div>

                          <div>
                            <label className="block text-xs font-semibold text-on-surface-variant mb-1.5">
                              State *
                            </label>
                            <input
                              type="text"
                              value={formData.state}
                              onChange={(e) =>
                                setFormData({ ...formData, state: e.target.value })
                              }
                              className={`w-full text-xs sm:text-sm px-3.5 py-2.5 rounded-lg border ${
                                errors.state ? 'border-red-500' : 'border-border-neutral'
                              } focus:border-brand-forest outline-none`}
                              placeholder="e.g. Tamil Nadu"
                            />
                            {errors.state && (
                              <p className="mt-1 text-xs text-red-600">{errors.state}</p>
                            )}
                          </div>

                          <div>
                            <label className="block text-xs font-semibold text-on-surface-variant mb-1.5">
                              Pincode *
                            </label>
                            <input
                              type="text"
                              value={formData.pincode}
                              onChange={(e) =>
                                setFormData({ ...formData, pincode: e.target.value })
                              }
                              className={`w-full text-xs sm:text-sm px-3.5 py-2.5 rounded-lg border ${
                                errors.pincode ? 'border-red-500' : 'border-border-neutral'
                              } focus:border-brand-forest outline-none`}
                              placeholder="e.g. 600066"
                            />
                            {errors.pincode && (
                              <p className="mt-1 text-xs text-red-600">{errors.pincode}</p>
                            )}
                          </div>

                          <div>
                            <label className="block text-xs font-semibold text-on-surface-variant mb-1.5">
                              Country *
                            </label>
                            <input
                              type="text"
                              value={formData.country}
                              onChange={(e) =>
                                setFormData({ ...formData, country: e.target.value })
                              }
                              className={`w-full text-xs sm:text-sm px-3.5 py-2.5 rounded-lg border ${
                                errors.country ? 'border-red-500' : 'border-border-neutral'
                              } focus:border-brand-forest outline-none`}
                              placeholder="India"
                            />
                            {errors.country && (
                              <p className="mt-1 text-xs text-red-600">{errors.country}</p>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* STEP 3: Background Details (Persona Specific) */}
                {currentStep === 3 && (
                  <div className="space-y-6">
                    <div className="flex items-center gap-2 pb-2 border-b border-border-neutral">
                      <span className="text-xs font-bold text-brand-forest bg-surface-leaf px-2.5 py-0.5 rounded">
                        STEP 03
                      </span>
                      <h3 className="text-sm font-bold text-on-surface uppercase tracking-wider font-display">
                        {formData.applicantType === 'Student'
                          ? 'Academic Information'
                          : formData.applicantType === 'Institution Representative'
                          ? 'Institution Requirements'
                          : 'Professional & Domain Background'}
                      </h3>
                    </div>

                    {formData.applicantType === 'Student' && (
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
                        <div>
                          <label className="block text-xs font-semibold text-on-surface-variant mb-1.5">
                            College / University Name *
                          </label>
                          <input
                            type="text"
                            value={formData.collegeName || ''}
                            onChange={(e) =>
                              setFormData({ ...formData, collegeName: e.target.value })
                            }
                            className={`w-full text-xs sm:text-sm px-3.5 py-2.5 rounded-lg border ${
                              errors.collegeName ? 'border-red-500' : 'border-border-neutral'
                            } focus:border-brand-forest outline-none`}
                            placeholder="e.g. Loyola College"
                          />
                          {errors.collegeName && (
                            <p className="mt-1 text-xs text-red-600">{errors.collegeName}</p>
                          )}
                        </div>

                        <div>
                          <label className="block text-xs font-semibold text-on-surface-variant mb-1.5">
                            Department / Major *
                          </label>
                          <input
                            type="text"
                            value={formData.department || ''}
                            onChange={(e) =>
                              setFormData({ ...formData, department: e.target.value })
                            }
                            className={`w-full text-xs sm:text-sm px-3.5 py-2.5 rounded-lg border ${
                              errors.department ? 'border-red-500' : 'border-border-neutral'
                            } focus:border-brand-forest outline-none`}
                            placeholder="e.g. Computer Science / B.Tech IT"
                          />
                          {errors.department && (
                            <p className="mt-1 text-xs text-red-600">{errors.department}</p>
                          )}
                        </div>

                        <div>
                          <label className="block text-xs font-semibold text-on-surface-variant mb-1.5">
                            Year of Study
                          </label>
                          <select
                            value={formData.yearOfStudy || '3rd Year'}
                            onChange={(e) =>
                              setFormData({ ...formData, yearOfStudy: e.target.value })
                            }
                            className="w-full text-xs sm:text-sm px-3.5 py-2.5 rounded-lg border border-border-neutral focus:border-brand-forest outline-none bg-white"
                          >
                            {YEARS_OF_STUDY.map((yr) => (
                              <option key={yr} value={yr}>
                                {yr}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>
                    )}

                    {(formData.applicantType === 'Trainer' ||
                      formData.applicantType === 'Working Professional' ||
                      formData.applicantType === 'Faculty') && (
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
                        <div>
                          <label className="block text-xs font-semibold text-on-surface-variant mb-1.5">
                            Current Role / Title *
                          </label>
                          <input
                            type="text"
                            value={formData.currentRole || ''}
                            onChange={(e) =>
                              setFormData({ ...formData, currentRole: e.target.value })
                            }
                            className={`w-full text-xs sm:text-sm px-3.5 py-2.5 rounded-lg border ${
                              errors.currentRole ? 'border-red-500' : 'border-border-neutral'
                            } focus:border-brand-forest outline-none`}
                            placeholder="e.g. Senior Software Engineer / Assistant Professor"
                          />
                          {errors.currentRole && (
                            <p className="mt-1 text-xs text-red-600">{errors.currentRole}</p>
                          )}
                        </div>

                        <div>
                          <label className="block text-xs font-semibold text-on-surface-variant mb-1.5">
                            Total Experience
                          </label>
                          <input
                            type="text"
                            value={formData.experience || ''}
                            onChange={(e) =>
                              setFormData({ ...formData, experience: e.target.value })
                            }
                            className="w-full text-xs sm:text-sm px-3.5 py-2.5 rounded-lg border border-border-neutral focus:border-brand-forest outline-none"
                            placeholder="e.g. 4 Years"
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-semibold text-on-surface-variant mb-1.5">
                            Primary Subject / Expertise *
                          </label>
                          <input
                            type="text"
                            value={formData.expertiseDomain || ''}
                            onChange={(e) =>
                              setFormData({ ...formData, expertiseDomain: e.target.value })
                            }
                            className={`w-full text-xs sm:text-sm px-3.5 py-2.5 rounded-lg border ${
                              errors.expertiseDomain ? 'border-red-500' : 'border-border-neutral'
                            } focus:border-brand-forest outline-none`}
                            placeholder="e.g. Python, Full Stack, Aptitude, Soft Skills"
                          />
                          {errors.expertiseDomain && (
                            <p className="mt-1 text-xs text-red-600">
                              {errors.expertiseDomain}
                            </p>
                          )}
                        </div>
                      </div>
                    )}

                    {formData.applicantType === 'Institution Representative' && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                        <div>
                          <label className="block text-xs font-semibold text-on-surface-variant mb-1.5">
                            Target Number of Students (Approx)
                          </label>
                          <input
                            type="text"
                            value={formData.numberOfStudents || ''}
                            onChange={(e) =>
                              setFormData({ ...formData, numberOfStudents: e.target.value })
                            }
                            className="w-full text-xs sm:text-sm px-3.5 py-2.5 rounded-lg border border-border-neutral focus:border-brand-forest outline-none"
                            placeholder="e.g. 120 Students (Batch of 2026)"
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-semibold text-on-surface-variant mb-1.5">
                            Brief Training Requirement *
                          </label>
                          <textarea
                            rows={3}
                            value={formData.trainingRequirement || ''}
                            onChange={(e) =>
                              setFormData({
                                ...formData,
                                trainingRequirement: e.target.value,
                              })
                            }
                            className={`w-full text-xs sm:text-sm p-3 rounded-lg border ${
                              errors.trainingRequirement
                                ? 'border-red-500'
                                : 'border-border-neutral'
                            } focus:border-brand-forest outline-none`}
                            placeholder="e.g. 30-hour bootcamp on Full Stack React & Node for 3rd year students"
                          />
                          {errors.trainingRequirement && (
                            <p className="mt-1 text-xs text-red-600">
                              {errors.trainingRequirement}
                            </p>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* STEP 4: Documents Upload */}
                {currentStep === 4 && (
                  <div className="space-y-6">
                    <div className="flex items-center gap-2 pb-2 border-b border-border-neutral">
                      <span className="text-xs font-bold text-brand-forest bg-surface-leaf px-2.5 py-0.5 rounded">
                        STEP 04
                      </span>
                      <h3 className="text-sm font-bold text-on-surface uppercase tracking-wider font-display">
                        Resume / Profile Document Upload
                      </h3>
                    </div>

                    <div className="p-8 rounded-xl border-2 border-dashed border-border-neutral bg-surface-subtle text-center space-y-3 relative hover:border-brand-forest/50 transition-colors">
                      <input
                        type="file"
                        id="resume-file-input"
                        onChange={handleFileChange}
                        accept=".pdf,.doc,.docx"
                        className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                      />

                      <div className="w-12 h-12 rounded-full bg-surface-leaf border border-border-neutral flex items-center justify-center text-brand-forest mx-auto">
                        <UploadCloud className="w-6 h-6 text-brand-forest" />
                      </div>

                      <div>
                        <div className="text-xs sm:text-sm font-semibold text-on-surface">
                          {formData.resumeFileName ? (
                            <span className="text-brand-forest flex items-center justify-center gap-2 font-bold">
                              <FileCheck className="w-4 h-4 text-brand-leaf" />
                              {formData.resumeFileName}
                            </span>
                          ) : (
                            'Click or drag to upload Resume / Profile Document (PDF, DOC, DOCX)'
                          )}
                        </div>
                        <div className="text-[11px] text-muted-text mt-1">
                          Maximum file size: 10 MB.
                          {formData.applicantType === 'Trainer'
                            ? ' (Required for trainer review)'
                            : ' (Optional for students/institutions)'}
                        </div>
                      </div>
                    </div>

                    {errors.resumeFile && (
                      <p className="text-xs text-red-600 flex items-center gap-1">
                        <AlertCircle className="w-3 h-3" />
                        {errors.resumeFile}
                      </p>
                    )}
                  </div>
                )}

                {/* STEP 5: Review & Submit */}
                {currentStep === 5 && (
                  <div className="space-y-6">
                    <div className="flex items-center gap-2 pb-2 border-b border-border-neutral">
                      <span className="text-xs font-bold text-brand-forest bg-surface-leaf px-2.5 py-0.5 rounded">
                        STEP 05
                      </span>
                      <h3 className="text-sm font-bold text-on-surface uppercase tracking-wider font-display">
                        Review Information &amp; Submit
                      </h3>
                    </div>

                    {/* Summary Card */}
                    <div className="p-6 rounded-xl bg-surface-subtle border border-border-neutral space-y-4 text-xs sm:text-sm">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pb-4 border-b border-border-neutral">
                        <div>
                          <span className="text-muted-text block text-xs">Applicant Type</span>
                          <span className="font-semibold text-brand-forest">
                            {formData.applicantType}
                          </span>
                        </div>
                        <div>
                          <span className="text-muted-text block text-xs">Interested Area</span>
                          <span className="font-semibold text-brand-forest">
                            {formData.interestedArea}
                          </span>
                        </div>
                        <div>
                          <span className="text-muted-text block text-xs">
                            {formData.applicantType === 'Institution Representative'
                              ? 'Contact Person'
                              : 'Applicant Name'}
                          </span>
                          <span className="font-semibold text-on-surface">
                            {formData.name || formData.contactPerson || 'Not provided'}
                          </span>
                        </div>
                        <div>
                          <span className="text-muted-text block text-xs">Email &amp; Phone</span>
                          <span className="font-semibold text-on-surface">
                            {formData.email} • {formData.phone}
                          </span>
                        </div>
                        <div className="sm:col-span-2">
                          <span className="text-muted-text block text-xs">Location &amp; Address</span>
                          <span className="font-semibold text-on-surface">
                            {formData.addressLine1}
                            {formData.addressLine2 ? `, ${formData.addressLine2}` : ''}
                            {formData.city ? `, ${formData.city}` : ''}
                            {formData.state ? `, ${formData.state}` : ''}
                            {formData.pincode ? ` - ${formData.pincode}` : ''}
                            {formData.country ? `, ${formData.country}` : ''}
                          </span>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pb-4 border-b border-border-neutral">
                        {formData.applicantType === 'Student' && (
                          <>
                            <div>
                              <span className="text-muted-text block text-xs">College</span>
                              <span className="font-semibold text-on-surface">
                                {formData.collegeName}
                              </span>
                            </div>
                            <div>
                              <span className="text-muted-text block text-xs">Department &amp; Year</span>
                              <span className="font-semibold text-on-surface">
                                {formData.department} ({formData.yearOfStudy})
                              </span>
                            </div>
                          </>
                        )}

                        {formData.applicantType === 'Trainer' && (
                          <>
                            <div>
                              <span className="text-muted-text block text-xs">Current Role &amp; Exp</span>
                              <span className="font-semibold text-on-surface">
                                {formData.currentRole} ({formData.experience})
                              </span>
                            </div>
                            <div>
                              <span className="text-muted-text block text-xs">Expertise Domain</span>
                              <span className="font-semibold text-on-surface">
                                {formData.expertiseDomain}
                              </span>
                            </div>
                          </>
                        )}

                        {formData.applicantType === 'Institution Representative' && (
                          <>
                            <div>
                              <span className="text-muted-text block text-xs">Institution</span>
                              <span className="font-semibold text-on-surface">
                                {formData.institutionName}
                              </span>
                            </div>
                            <div>
                              <span className="text-muted-text block text-xs">Students &amp; Need</span>
                              <span className="font-semibold text-on-surface">
                                {formData.numberOfStudents || 'N/A'} • {formData.trainingRequirement}
                              </span>
                            </div>
                          </>
                        )}
                      </div>

                      <div>
                        <span className="text-muted-text block text-xs">Uploaded File</span>
                        <span className="font-semibold text-on-surface">
                          {formData.resumeFileName || 'None uploaded'}
                        </span>
                      </div>
                    </div>

                    {/* Agreement Checkbox */}
                    <div className="space-y-2">
                      <label className="flex items-start gap-2.5 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={formData.agreeToTerms}
                          onChange={(e) => {
                            setFormData({ ...formData, agreeToTerms: e.target.checked });
                            if (errors.agreeToTerms) {
                              setErrors((prev) => ({ ...prev, agreeToTerms: undefined }));
                            }
                          }}
                          className="mt-1 rounded text-brand-forest focus:ring-brand-forest"
                        />
                        <span className="text-xs text-muted-text leading-relaxed">
                          I confirm that the provided contact and profile information is accurate
                          and agree to be contacted by Aadhira Training &amp; Placement regarding
                          relevant course schedules, workshop details, or collaboration updates.
                        </span>
                      </label>

                      {errors.agreeToTerms && (
                        <p className="text-xs text-red-600 flex items-center gap-1">
                          <AlertCircle className="w-3 h-3" />
                          {errors.agreeToTerms}
                        </p>
                      )}
                    </div>
                  </div>
                )}

                {/* Form Buttons */}
                <div className="pt-4 flex flex-col sm:flex-row items-center justify-between gap-4 border-t border-border-neutral">
                  <div className="flex items-center gap-2 text-xs text-muted-text">
                    <Lock className="w-4 h-4 text-brand-forest" />
                    <span>Direct submission to Aadhira Training &amp; Placement desk</span>
                  </div>

                  <div className="flex items-center gap-3 w-full sm:w-auto">
                    {currentStep > 1 && (
                      <Button
                        type="button"
                        variant="outline"
                        onClick={handleBack}
                        leftIcon={<ArrowLeft className="w-4 h-4" />}
                      >
                        Back
                      </Button>
                    )}

                    {currentStep < 5 ? (
                      <Button
                        type="button"
                        variant="primary"
                        onClick={handleNext}
                        rightIcon={<ArrowRight className="w-4 h-4" />}
                      >
                        Continue
                      </Button>
                    ) : (
                      <Button
                        type="submit"
                        variant="primary"
                        isLoading={isSubmitting}
                        rightIcon={<CheckCircle2 className="w-4 h-4" />}
                      >
                        Submit Application
                      </Button>
                    )}
                  </div>
                </div>
              </div>
            </form>
          )}
        </div>
      </div>
    </section>
  );
};
