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
  Check,
  Layers,
} from 'lucide-react';
import { AnimatePresence, m } from 'framer-motion';
import { StepIndicator } from '../components/StepIndicator';
import { Button } from '../components/Button';
import {
  APPLICANT_TYPES,
  INTEREST_CATEGORIES,
} from '../data/siteData';
import type { ApplicationFormData, FormErrors, ApplicantType } from '../types';
import { submitApplication } from '../services/api';

const STEP_TITLES = [
  'Profile Type',
  'Contact Info',
  'Background',
  'Documents',
  'Review & Submit',
];

const initialFormData: ApplicationFormData = {
  applicantType: 'Trainer',
  interestCategory: '',
  interestedSubtopics: [],
  interestedArea: '',
  name: '',
  email: '',
  phone: '',
  addressLine1: '',
  addressLine2: '',
  city: '',
  state: '',
  pincode: '',
  country: 'India',
  currentRole: '',
  experience: '',
  expertiseDomain: '',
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
      if (!formData.interestCategory) {
        newErrors.interestCategory = 'Please select a primary area of interest category.';
      }
      if (!formData.interestedSubtopics || formData.interestedSubtopics.length === 0) {
        newErrors.interestedArea = 'Please select at least one subtopic in this area.';
      }
    }

    if (step === 2) {
      if (!formData.name.trim()) {
        newErrors.name = 'Full name is required.';
      } else if (formData.name.trim().length < 2) {
        newErrors.name = 'Please enter a valid full name.';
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
      if (!formData.currentRole?.trim()) {
        newErrors.currentRole = 'Current role / title is required.';
      }
      if (!formData.experience?.trim()) {
        newErrors.experience = 'Please select your total experience.';
      }
      if (!formData.expertiseDomain?.trim()) {
        newErrors.expertiseDomain = 'Primary training / domain expertise is required.';
      }
    }

    if (step === 4) {
      // Resume is required for ALL profile types
      if (!formData.resumeFile) {
        newErrors.resumeFile = 'Resume / Profile document is required.';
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

    const maxSize = 1 * 1024 * 1024; // 1 MB max size
    if (file.size > maxSize) {
      setErrors((prev) => ({
        ...prev,
        resumeFile: 'File size must be 1 MB or less.',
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
              Register for upcoming training programs, placement opportunities, trainer
              onboarding, and technical mentoring tracks.
            </p>
          </div>
        )}

        {/* Application Form Container */}
        <div className="rounded-2xl bg-white border border-border-neutral shadow-card overflow-hidden">
          {submissionResult?.success ? (
            <m.div
              key="submission-success"
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
              className="p-8 sm:p-14 text-center space-y-6"
            >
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
            </m.div>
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
                <AnimatePresence mode="wait" initial={false}>
                  <m.div
                    key={`step-${currentStep}`}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                  >
                {/* STEP 1: Applicant Profile & Hierarchical Area of Interest */}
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

                    <div className="space-y-6">
                      {/* Profile Type Selector (5 New Options) */}
                      <div>
                        <label className="block text-xs font-semibold text-on-surface-variant mb-2">
                          I am applying as a: *
                        </label>
                        <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-5 gap-3">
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
                                    ? 'bg-surface-leaf border-brand-forest text-brand-forest font-bold ring-1 ring-brand-forest shadow-sm'
                                    : 'border-border-neutral hover:bg-surface-subtle text-on-surface'
                                }`}
                              >
                                <span className="text-xs sm:text-sm block">{type}</span>
                              </button>
                            );
                          })}
                        </div>
                        {errors.applicantType && (
                          <p className="mt-1 text-xs text-red-600">{errors.applicantType}</p>
                        )}
                      </div>

                      {/* Hierarchical Area of Interest Picker */}
                      <div className="pt-2">
                        <div className="flex items-center justify-between mb-2">
                          <label className="block text-xs font-semibold text-on-surface-variant">
                            Primary Area of Interest: *
                          </label>
                          {formData.interestCategory && (
                            <button
                              type="button"
                              onClick={() =>
                                setFormData({
                                  ...formData,
                                  interestCategory: '',
                                  interestedSubtopics: [],
                                  interestedArea: '',
                                })
                              }
                              className="text-xs font-semibold text-brand-forest hover:text-brand-dark flex items-center gap-1 transition-colors"
                            >
                              <ArrowLeft className="w-3.5 h-3.5" /> Change category
                            </button>
                          )}
                        </div>

                        {!formData.interestCategory ? (
                          /* Step A: 6 Category Cards */
                          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                            {INTEREST_CATEGORIES.map((cat) => (
                              <button
                                key={cat.name}
                                type="button"
                                onClick={() => {
                                  setFormData({
                                    ...formData,
                                    interestCategory: cat.name,
                                    interestedSubtopics: [],
                                    interestedArea: '',
                                  });
                                  setErrors((prev) => ({
                                    ...prev,
                                    interestCategory: undefined,
                                    interestedArea: undefined,
                                  }));
                                }}
                                className="p-4 rounded-xl border border-border-neutral bg-surface-subtle/50 hover:bg-surface-leaf hover:border-brand-forest/60 text-left transition-all group flex flex-col justify-between"
                              >
                                <div>
                                  <div className="flex items-center gap-2 mb-1.5">
                                    <Layers className="w-4 h-4 text-brand-forest group-hover:scale-110 transition-transform" />
                                    <span className="font-bold text-xs sm:text-sm text-on-surface group-hover:text-brand-forest transition-colors">
                                      {cat.name}
                                    </span>
                                  </div>
                                  <span className="text-[11px] text-muted-text">
                                    {cat.subtopics.length} specialized subtopics
                                  </span>
                                </div>
                                <div className="text-[11px] font-semibold text-brand-forest mt-3 flex items-center gap-1 opacity-80 group-hover:opacity-100">
                                  <span>Select topics</span>
                                  <ArrowRight className="w-3 h-3" />
                                </div>
                              </button>
                            ))}
                          </div>
                        ) : (
                          /* Step B: Subtopics Multi-Select Checklist */
                          <div className="p-4 rounded-xl border border-border-neutral bg-surface-subtle/40 space-y-3">
                            <div className="flex items-center justify-between border-b border-border-neutral pb-2.5">
                              <div className="flex items-center gap-2">
                                <span className="text-xs text-muted-text">Category:</span>
                                <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-surface-leaf text-brand-forest border border-brand-forest/30">
                                  {formData.interestCategory}
                                </span>
                              </div>
                              <span className="text-xs font-medium text-muted-text">
                                {formData.interestedSubtopics.length} selected (at least 1 required)
                              </span>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2 pt-1">
                              {INTEREST_CATEGORIES.find(
                                (c) => c.name === formData.interestCategory
                              )?.subtopics.map((subtopic) => {
                                const isChecked = formData.interestedSubtopics.includes(subtopic);
                                return (
                                  <button
                                    key={subtopic}
                                    type="button"
                                    onClick={() => {
                                      const updated = isChecked
                                        ? formData.interestedSubtopics.filter((s) => s !== subtopic)
                                        : [...formData.interestedSubtopics, subtopic];
                                      setFormData({
                                        ...formData,
                                        interestedSubtopics: updated,
                                        interestedArea: updated.join(', '),
                                      });
                                      if (updated.length > 0) {
                                        setErrors((prev) => ({ ...prev, interestedArea: undefined }));
                                      }
                                    }}
                                    className={`p-2.5 rounded-lg border text-left text-xs transition-all flex items-center justify-between gap-2 ${
                                      isChecked
                                        ? 'bg-surface-leaf border-brand-forest text-brand-forest font-bold ring-1 ring-brand-forest'
                                        : 'bg-white border-border-neutral text-on-surface hover:bg-surface-subtle'
                                    }`}
                                  >
                                    <span className="truncate">{subtopic}</span>
                                    <div
                                      className={`w-4 h-4 rounded border flex items-center justify-center flex-shrink-0 ${
                                        isChecked
                                          ? 'bg-brand-forest border-brand-forest text-white'
                                          : 'border-border-neutral bg-white'
                                      }`}
                                    >
                                      {isChecked && <Check className="w-3 h-3 stroke-[3]" />}
                                    </div>
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        )}

                        {errors.interestCategory && (
                          <p className="mt-1.5 text-xs text-red-600">{errors.interestCategory}</p>
                        )}
                        {errors.interestedArea && (
                          <p className="mt-1.5 text-xs text-red-600">{errors.interestedArea}</p>
                        )}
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

                    <div className="space-y-5">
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
                            } focus:border-brand-forest outline-none bg-white`}
                            placeholder="e.g. Ramesh Kumar"
                          />
                          {errors.name && (
                            <p className="mt-1 text-xs text-red-600">{errors.name}</p>
                          )}
                        </div>

                        <div>
                          <label className="block text-xs font-semibold text-on-surface-variant mb-1.5">
                            Email Address *
                          </label>
                          <input
                            type="email"
                            value={formData.email}
                            onChange={(e) =>
                              setFormData({ ...formData, email: e.target.value })
                            }
                            className={`w-full text-xs sm:text-sm px-3.5 py-2.5 rounded-lg border ${
                              errors.email ? 'border-red-500' : 'border-border-neutral'
                            } focus:border-brand-forest outline-none bg-white`}
                            placeholder="e.g. ramesh@example.com"
                          />
                          {errors.email && (
                            <p className="mt-1 text-xs text-red-600">{errors.email}</p>
                          )}
                        </div>

                        <div>
                          <label className="block text-xs font-semibold text-on-surface-variant mb-1.5">
                            Phone Number *
                          </label>
                          <input
                            type="tel"
                            value={formData.phone}
                            onChange={(e) =>
                              setFormData({ ...formData, phone: e.target.value })
                            }
                            className={`w-full text-xs sm:text-sm px-3.5 py-2.5 rounded-lg border ${
                              errors.phone ? 'border-red-500' : 'border-border-neutral'
                            } focus:border-brand-forest outline-none bg-white`}
                            placeholder="e.g. +91 98765 43210"
                          />
                          {errors.phone && (
                            <p className="mt-1 text-xs text-red-600">{errors.phone}</p>
                          )}
                        </div>
                      </div>

                      {/* Location & Address */}
                      <div className="pt-2 border-t border-border-neutral">
                        <span className="block text-xs font-bold uppercase tracking-wider text-muted-text mb-3">
                          Location &amp; Address Details
                        </span>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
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
                              } focus:border-brand-forest outline-none bg-white`}
                              placeholder="Door No, Street Name, Area"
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
                              className="w-full text-xs sm:text-sm px-3.5 py-2.5 rounded-lg border border-border-neutral focus:border-brand-forest outline-none bg-white"
                              placeholder="Landmark, Apartment, Suite"
                            />
                          </div>
                        </div>

                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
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
                              } focus:border-brand-forest outline-none bg-white`}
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
                              } focus:border-brand-forest outline-none bg-white`}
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
                              maxLength={6}
                              className={`w-full text-xs sm:text-sm px-3.5 py-2.5 rounded-lg border ${
                                errors.pincode ? 'border-red-500' : 'border-border-neutral'
                              } focus:border-brand-forest outline-none bg-white font-mono`}
                              placeholder="e.g. 600001"
                            />
                            {errors.pincode && (
                              <p className="mt-1 text-xs text-red-600">{errors.pincode}</p>
                            )}
                          </div>

                          <div>
                            <label className="block text-xs font-semibold text-on-surface-variant mb-1.5">
                              Country
                            </label>
                            <input
                              type="text"
                              value={formData.country}
                              onChange={(e) =>
                                setFormData({ ...formData, country: e.target.value })
                              }
                              className="w-full text-xs sm:text-sm px-3.5 py-2.5 rounded-lg border border-border-neutral focus:border-brand-forest outline-none bg-white"
                              placeholder="India"
                            />
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* STEP 3: Professional & Domain Background (All 5 Profile Types) */}
                {currentStep === 3 && (
                  <div className="space-y-6">
                    <div className="flex items-center gap-2 pb-2 border-b border-border-neutral">
                      <span className="text-xs font-bold text-brand-forest bg-surface-leaf px-2.5 py-0.5 rounded">
                        STEP 03
                      </span>
                      <h3 className="text-sm font-bold text-on-surface uppercase tracking-wider font-display">
                        Professional &amp; Domain Background
                      </h3>
                    </div>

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
                          } focus:border-brand-forest outline-none bg-white`}
                          placeholder="e.g. Senior Software Engineer / Technical Lead"
                        />
                        {errors.currentRole && (
                          <p className="mt-1 text-xs text-red-600">{errors.currentRole}</p>
                        )}
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-on-surface-variant mb-1.5">
                          Total Experience *
                        </label>
                        <select
                          value={formData.experience || ''}
                          onChange={(e) => {
                            setFormData({ ...formData, experience: e.target.value });
                            if (errors.experience) {
                              setErrors((prev) => ({ ...prev, experience: undefined }));
                            }
                          }}
                          className={`w-full text-xs sm:text-sm px-3.5 py-2.5 rounded-lg border ${
                            errors.experience ? 'border-red-500' : 'border-border-neutral'
                          } focus:border-brand-forest outline-none bg-white`}
                        >
                          <option value="" disabled>
                            Select your experience level
                          </option>
                          <option value="0 - 2 Years">0 - 2 Years</option>
                          <option value="3 - 5 Years">3 - 5 Years</option>
                          <option value="6 - 10 Years">6 - 10 Years</option>
                          <option value="10+ Years">10+ Years</option>
                        </select>
                        {errors.experience && (
                          <p className="mt-1 text-xs text-red-600">{errors.experience}</p>
                        )}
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
                          } focus:border-brand-forest outline-none bg-white`}
                          placeholder="e.g. Python, Full-Stack Web Development, AI/ML"
                        />
                        {errors.expertiseDomain && (
                          <p className="mt-1 text-xs text-red-600">
                            {errors.expertiseDomain}
                          </p>
                        )}
                      </div>
                    </div>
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
                        Resume / Profile Document Upload <span className="text-red-500">*</span>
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
                            'Click or drag to upload Resume / Profile Document (PDF, DOC, DOCX) *'
                          )}
                        </div>
                        <div className="text-[11px] text-muted-text mt-1">
                          Maximum file size: 1 MB. (Required for applicant profile review)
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
                          <div className="mt-0.5">
                            {formData.interestCategory && (
                              <span className="inline-block px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-surface-leaf text-brand-forest border border-brand-forest/20 mr-2 mb-1">
                                {formData.interestCategory}
                              </span>
                            )}
                            <span className="font-semibold text-on-surface">
                              {formData.interestedArea || 'None selected'}
                            </span>
                          </div>
                        </div>
                        <div>
                          <span className="text-muted-text block text-xs">
                            Applicant Name
                          </span>
                          <span className="font-semibold text-on-surface">
                            {formData.name || 'Not provided'}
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
                        <div>
                          <span className="text-muted-text block text-xs">Current Role &amp; Experience</span>
                          <span className="font-semibold text-on-surface">
                            {formData.currentRole} ({formData.experience})
                          </span>
                        </div>
                        <div>
                          <span className="text-muted-text block text-xs">Expertise / Domain</span>
                          <span className="font-semibold text-on-surface">
                            {formData.expertiseDomain}
                          </span>
                        </div>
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
                  </m.div>
                </AnimatePresence>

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
