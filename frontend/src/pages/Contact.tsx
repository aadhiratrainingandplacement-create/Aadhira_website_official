import React, { useState, useEffect } from 'react';
import {
  Mail,
  Phone,
  MapPin,
  Clock,
  Send,
  CheckCircle2,
  AlertCircle,
  Search,
  Check,
  X,
} from 'lucide-react';
import { SectionHeader } from '../components/SectionHeader';
import { Card } from '../components/Card';
import { Button } from '../components/Button';
import { CONTACT_INFO } from '../data/contact';
import { INQUIRY_WITH_SUBCATEGORIES, COURSE_SUBCATEGORIES } from '../data/inquiryCourses';
import { submitContactInquiry } from '../services/api';

export const Contact: React.FC = () => {
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    inquiryType: 'College Training Partnership',
    subCategories: [] as string[],
    message: '',
  });
  const [courseSearch, setCourseSearch] = useState('');

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const showSubCategories = INQUIRY_WITH_SUBCATEGORIES.has(formData.inquiryType);
  const filteredCourses = courseSearch.trim()
    ? COURSE_SUBCATEGORIES.filter((course) =>
        course.toLowerCase().includes(courseSearch.trim().toLowerCase())
      )
    : COURSE_SUBCATEGORIES;

  const toggleSubCategory = (course: string) => {
    setFormData((prev) => {
      const exists = prev.subCategories.includes(course);
      return {
        ...prev,
        subCategories: exists
          ? prev.subCategories.filter((c) => c !== course)
          : [...prev.subCategories, course],
      };
    });
    if (errors.subCategories) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next.subCategories;
        return next;
      });
    }
  };

  const validate = () => {
    const errs: Record<string, string> = {};
    if (!formData.name.trim()) errs.name = 'Name is required.';
    if (!formData.email.trim()) {
      errs.email = 'Email is required.';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email.trim())) {
      errs.email = 'Invalid email address.';
    }
    if (!formData.phone.trim()) {
      errs.phone = 'Phone number is required.';
    } else if (!/^[+\d][\d\s\-()]{6,19}$/.test(formData.phone.trim())) {
      errs.phone = 'Please enter a valid phone number.';
    }
    if (showSubCategories && formData.subCategories.length === 0) {
      errs.subCategories = 'Please select at least one course / domain.';
    }
    if (!formData.message.trim()) errs.message = 'Please enter your message.';

    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    setIsSubmitting(true);
    try {
      await submitContactInquiry(formData);
      setSubmitted(true);
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : 'Error sending message. Try again.';
      setErrors({ general: msg });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="w-full">
      {/* Header */}
      <section className="py-16 lg:py-24 bg-surface-subtle border-b border-border-neutral">
        <div className="max-w-7xl mx-auto px-6">
          <SectionHeader
            badge="CONTACT US"
            title="Connect with Aadhira Training &amp; Placement"
            description="Whether you are a student exploring courses, a college planning training programs, or a trainer seeking teaching opportunities, we are here to assist you."
          />
        </div>
      </section>

      {/* Contact Content */}
      <section className="py-16 lg:py-20 bg-white">
        <div className="max-w-5xl mx-auto px-6 space-y-14">
          {/* Inquiry Form Top (Larger, Full Width) */}
          <div className="p-8 sm:p-12 rounded-2xl bg-white border border-border-neutral shadow-card">
            {submitted ? (
              <div className="py-12 text-center space-y-4">
                <div className="w-14 h-14 rounded-full bg-surface-leaf border border-brand-leaf/30 flex items-center justify-center text-brand-forest mx-auto">
                  <CheckCircle2 className="w-8 h-8 text-brand-leaf" />
                </div>
                <h3 className="font-display text-2xl font-bold text-on-surface">
                  Message Received
                </h3>
                <p className="text-sm text-muted-text max-w-md mx-auto">
                  Thank you for reaching out. A coordinator from Aadhira Training &amp;
                  Placement will respond to your message shortly.
                </p>
                <div className="pt-4">
                  <Button
                    variant="outline"
                    onClick={() => {
                      setSubmitted(false);
                      setCourseSearch('');
                      setFormData({
                        name: '',
                        email: '',
                        phone: '',
                        inquiryType: 'College Training Partnership',
                        subCategories: [],
                        message: '',
                      });
                    }}
                  >
                    Send Another Inquiry
                  </Button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-6">
                <div className="pb-4 border-b border-border-neutral">
                  <h3 className="font-display text-2xl font-bold text-on-surface">
                    Direct Inquiry Form
                  </h3>
                  <p className="text-sm text-muted-text mt-1">
                    Please fill in your details and message below.
                  </p>
                </div>

                {errors.general && (
                  <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700 flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 flex-shrink-0" />
                    <span>{errors.general}</span>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div>
                    <label className="block text-sm font-semibold text-on-surface-variant mb-2">
                      Your Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={formData.name}
                      onChange={(e) =>
                        setFormData({ ...formData, name: e.target.value })
                      }
                      className={`w-full text-sm px-4 py-3 rounded-lg border ${
                        errors.name ? 'border-red-500' : 'border-border-neutral'
                      } focus:border-brand-forest focus:ring-1 focus:ring-brand-forest outline-none`}
                      placeholder="e.g. Srinath"
                    />
                    {errors.name && (
                      <p className="text-xs text-red-600 mt-1">{errors.name}</p>
                    )}
                  </div>

                  <div>
                    <label className="block text-sm font-semibold text-on-surface-variant mb-2">
                      Email Address *
                    </label>
                    <input
                      type="email"
                      required
                      value={formData.email}
                      onChange={(e) =>
                        setFormData({ ...formData, email: e.target.value })
                      }
                      className={`w-full text-sm px-4 py-3 rounded-lg border ${
                        errors.email ? 'border-red-500' : 'border-border-neutral'
                      } focus:border-brand-forest focus:ring-1 focus:ring-brand-forest outline-none`}
                      placeholder="name@example.com"
                    />
                    {errors.email && (
                      <p className="text-xs text-red-600 mt-1">{errors.email}</p>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div>
                    <label className="block text-sm font-semibold text-on-surface-variant mb-2">
                      Phone Number *
                    </label>
                    <input
                      type="tel"
                      required
                      value={formData.phone}
                      onChange={(e) =>
                        setFormData({ ...formData, phone: e.target.value })
                      }
                      className={`w-full text-sm px-4 py-3 rounded-lg border ${
                        errors.phone ? 'border-red-500' : 'border-border-neutral'
                      } focus:border-brand-forest focus:ring-1 focus:ring-brand-forest outline-none`}
                      placeholder="+91 98765 43210"
                    />
                    {errors.phone && (
                      <p className="text-xs text-red-600 mt-1">{errors.phone}</p>
                    )}
                  </div>

                  <div>
                    <label className="block text-sm font-semibold text-on-surface-variant mb-2">
                      Inquiry Nature
                    </label>
                    <select
                      value={formData.inquiryType}
                      onChange={(e) => {
                        const value = e.target.value;
                        setFormData((prev) => ({
                          ...prev,
                          inquiryType: value,
                          subCategories: INQUIRY_WITH_SUBCATEGORIES.has(value)
                            ? prev.subCategories
                            : [],
                        }));
                        setCourseSearch('');
                        if (errors.subCategories) {
                          setErrors((prev) => {
                            const next = { ...prev };
                            delete next.subCategories;
                            return next;
                          });
                        }
                      }}
                      className="w-full text-sm px-4 py-3 rounded-lg border border-border-neutral focus:border-brand-forest focus:ring-1 focus:ring-brand-forest outline-none bg-white text-on-surface"
                    >
                      <option value="College Training Partnership">
                        College Training Partnership
                      </option>
                      <option value="Student Course Enrollment">
                        Student Course Enrollment
                      </option>
                      <option value="Placement Support">
                        Placement Support Inquiry
                      </option>
                      <option value="Become a Trainer">
                        Become a Trainer / Mentor
                      </option>
                      <option value="General Question">General Question</option>
                    </select>
                  </div>
                </div>

                {showSubCategories && (
                  <div className="rounded-xl border border-border-neutral bg-surface-subtle/60 p-4 sm:p-5 space-y-3">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div>
                        <label className="block text-sm font-semibold text-on-surface-variant">
                          {formData.inquiryType === 'Student Course Enrollment'
                            ? 'Select Courses *'
                            : 'Select Training Domains *'}
                        </label>
                        <p className="text-xs text-muted-text mt-0.5">
                          Choose one or more sub-categories that match your interest.
                        </p>
                      </div>
                      {formData.subCategories.length > 0 && (
                        <button
                          type="button"
                          onClick={() =>
                            setFormData((prev) => ({ ...prev, subCategories: [] }))
                          }
                          className="inline-flex items-center gap-1 text-xs font-medium text-brand-forest hover:underline self-start sm:self-center"
                        >
                          <X className="w-3.5 h-3.5" />
                          Clear ({formData.subCategories.length})
                        </button>
                      )}
                    </div>

                    <div className="relative">
                      <Search className="w-4 h-4 text-muted-text absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        type="text"
                        value={courseSearch}
                        onChange={(e) => setCourseSearch(e.target.value)}
                        className="w-full text-sm pl-10 pr-4 py-2.5 rounded-lg border border-border-neutral bg-white focus:border-brand-forest focus:ring-1 focus:ring-brand-forest outline-none"
                        placeholder="Search courses or domains..."
                      />
                    </div>

                    <div className="max-h-56 overflow-y-auto pr-1 flex flex-wrap gap-2">
                      {filteredCourses.length === 0 ? (
                        <p className="text-xs text-muted-text py-3">
                          No matching courses found for &ldquo;{courseSearch}&rdquo;.
                        </p>
                      ) : (
                        filteredCourses.map((course) => {
                          const isSelected = formData.subCategories.includes(course);
                          return (
                            <button
                              key={course}
                              type="button"
                              onClick={() => toggleSubCategory(course)}
                              aria-pressed={isSelected}
                              className={`inline-flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-full border transition-colors ${
                                isSelected
                                  ? 'bg-brand-forest text-white border-brand-forest'
                                  : 'bg-white text-on-surface-variant border-border-neutral hover:border-brand-forest hover:text-brand-forest'
                              }`}
                            >
                              {isSelected && <Check className="w-3 h-3 flex-shrink-0" />}
                              <span>{course}</span>
                            </button>
                          );
                        })
                      )}
                    </div>

                    {errors.subCategories && (
                      <p className="text-xs text-red-600">{errors.subCategories}</p>
                    )}
                  </div>
                )}

                <div>
                  <label className="block text-sm font-semibold text-on-surface-variant mb-2">
                    Message / Requirements *
                  </label>
                  <textarea
                    rows={6}
                    required
                    value={formData.message}
                    onChange={(e) =>
                      setFormData({ ...formData, message: e.target.value })
                    }
                    className={`w-full text-sm p-4 rounded-lg border ${
                      errors.message ? 'border-red-500' : 'border-border-neutral'
                    } focus:border-brand-forest focus:ring-1 focus:ring-brand-forest outline-none`}
                    placeholder="Share your course requirements, batch size, or inquiry..."
                  />
                  {errors.message && (
                    <p className="text-xs text-red-600 mt-1">{errors.message}</p>
                  )}
                </div>

                <div className="pt-2">
                  <Button
                    type="submit"
                    variant="primary"
                    isLoading={isSubmitting}
                    rightIcon={<Send className="w-4 h-4" />}
                    className="w-full sm:w-auto px-8 py-3"
                  >
                    Send Inquiry
                  </Button>
                </div>
              </form>
            )}
          </div>

          {/* Contact Details Bottom */}
          <div className="space-y-6">
            <div className="space-y-2 text-center sm:text-left">
              <h3 className="font-display text-2xl font-bold text-on-surface">
                Get in Touch
              </h3>
              <p className="text-sm text-muted-text leading-relaxed">
                Reach out directly to our team regarding course inquiries, college
                workshops, or trainer collaboration.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Card bg="subtle" padding="md" className="flex items-start gap-4">
                <div className="w-10 h-10 rounded-lg bg-surface-leaf border border-border-neutral flex items-center justify-center text-brand-forest flex-shrink-0">
                  <Phone className="w-5 h-5" />
                </div>
                <div>
                  <span className="text-xs text-muted-text block">Phone / Helpline</span>
                  <a
                    href={`tel:${CONTACT_INFO.phoneRaw}`}
                    className="text-sm font-semibold text-brand-forest hover:underline"
                  >
                    {CONTACT_INFO.phoneDisplay}
                  </a>
                </div>
              </Card>

              <Card bg="subtle" padding="md" className="flex items-start gap-4">
                <div className="w-10 h-10 rounded-lg bg-surface-leaf border border-border-neutral flex items-center justify-center text-brand-forest flex-shrink-0">
                  <Mail className="w-5 h-5" />
                </div>
                <div>
                  <span className="text-xs text-muted-text block">Email Address</span>
                  <a
                    href={`mailto:${CONTACT_INFO.email}`}
                    className="text-sm font-semibold text-brand-forest hover:underline break-all"
                  >
                    {CONTACT_INFO.email}
                  </a>
                </div>
              </Card>

              <Card bg="subtle" padding="md" className="flex items-start gap-4">
                <div className="w-10 h-10 rounded-lg bg-surface-leaf border border-border-neutral flex items-center justify-center text-brand-forest flex-shrink-0">
                  <MapPin className="w-5 h-5" />
                </div>
                <div>
                  <span className="text-xs text-muted-text block">Location</span>
                  <p className="text-sm font-medium text-on-surface">
                    {CONTACT_INFO.address}
                  </p>
                </div>
              </Card>

              <Card bg="subtle" padding="md" className="flex items-start gap-4">
                <div className="w-10 h-10 rounded-lg bg-surface-leaf border border-border-neutral flex items-center justify-center text-brand-forest flex-shrink-0">
                  <Clock className="w-5 h-5" />
                </div>
                <div>
                  <span className="text-xs text-muted-text block">Working Hours</span>
                  <p className="text-sm font-medium text-on-surface">
                    {CONTACT_INFO.workingHours}
                  </p>
                </div>
              </Card>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
