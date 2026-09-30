import React, { useState, useEffect } from 'react';
import {
  X,
  Mail,
  Phone,
  GraduationCap,
  Briefcase,
  Building,
  FileText,
  Download,
  Save,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Calendar,
  Layers,
  ExternalLink,
  MapPin,
  Send,
} from 'lucide-react';
import { StatusBadge } from './StatusBadge';
import { Button } from '../Button';
import { OpportunitySelectionModal } from './OpportunitySelectionModal';
import {
  adminApi,
  type ApplicationDetail,
} from '../../services/adminApi';

interface ApplicationDetailsModalProps {
  applicationId: number | null;
  onClose: () => void;
  onApplicationUpdated: (updated: ApplicationDetail) => void;
}

export const ApplicationDetailsModal: React.FC<ApplicationDetailsModalProps> = ({
  applicationId,
  onClose,
  onApplicationUpdated,
}) => {
  const [detail, setDetail] = useState<ApplicationDetail | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [status, setStatus] = useState<string>('NEW');
  const [adminNotes, setAdminNotes] = useState<string>('');
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [saveSuccess, setSaveSuccess] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [showOpportunityModal, setShowOpportunityModal] = useState<boolean>(false);

  useEffect(() => {
    if (!applicationId) return;

    let isMounted = true;
    setIsLoading(true);
    setErrorMessage(null);
    setSaveSuccess(false);

    adminApi
      .getApplicationDetail(applicationId)
      .then((data) => {
        if (!isMounted) return;
        setDetail(data);
        setStatus(data.status);
        setAdminNotes(data.admin_notes || '');
      })
      .catch((err) => {
        if (!isMounted) return;
        setErrorMessage(err.message || 'Failed to load details.');
      })
      .finally(() => {
        if (isMounted) setIsLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [applicationId]);

  if (!applicationId) return null;

  const handleSave = async () => {
    setIsSaving(true);
    setErrorMessage(null);
    setSaveSuccess(false);

    try {
      const updated = await adminApi.updateApplication(applicationId, {
        status,
        admin_notes: adminNotes,
      });
      setDetail(updated);
      setSaveSuccess(true);
      onApplicationUpdated(updated);
      setTimeout(() => setSaveSuccess(false), 3000);
    } catch (err: unknown) {
      if (err instanceof Error) {
        setErrorMessage(err.message);
      } else {
        setErrorMessage('Failed to save changes.');
      }
    } finally {
      setIsSaving(false);
    }
  };

  const handleDownloadResume = async () => {
    if (!detail) return;
    try {
      await adminApi.downloadResume(
        detail.id,
        detail.resume_filename || `resume-${detail.reference_id}.pdf`
      );
    } catch {
      alert('Could not download resume.');
    }
  };

  const handleViewResume = async () => {
    if (!detail) return;
    try {
      const token = localStorage.getItem('aadhira_admin_token');
      const res = await fetch(`/api/admin/applications/${detail.id}/resume`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      if (!res.ok) throw new Error('Could not fetch resume.');
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      window.open(url, '_blank');
    } catch {
      alert('Could not open resume in viewer.');
    }
  };

  const formatFileSize = (bytes?: number | null) => {
    if (!bytes) return 'Unknown size';
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-brand-teal-dark/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6">
      <div className="bg-white border border-border-neutral rounded-2xl w-full max-w-3xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        {/* Modal Header */}
        <div className="px-6 py-5 border-b border-border-neutral flex items-center justify-between bg-surface-subtle">
          <div className="flex items-center space-x-3">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono font-bold text-base text-brand-forest">
                  {detail?.reference_id || 'Application Review'}
                </span>
                {detail && <StatusBadge status={detail.status} type="application" />}
                {detail?.interview_status && detail.interview_status !== 'NOT_INVITED' && (
                  <StatusBadge status={detail.interview_status} type="interview" />
                )}
                {detail?.work_status && detail.work_status !== 'NOT_ASSIGNED' && (
                  <StatusBadge status={detail.work_status} type="work" />
                )}
              </div>
              <p className="text-xs text-muted-text mt-0.5">
                Submitted on{' '}
                {detail ? new Date(detail.created_at).toLocaleString() : '...'}
              </p>
            </div>
          </div>
          <div className="flex items-center space-x-3">
            {detail && (
              <Button
                variant="primary"
                size="sm"
                onClick={() => setShowOpportunityModal(true)}
                leftIcon={<Send className="w-3.5 h-3.5" />}
              >
                Select for Opportunity
              </Button>
            )}
            <button
              onClick={onClose}
              className="p-2 rounded-lg text-muted-text hover:text-on-surface hover:bg-surface-card transition-colors"
              aria-label="Close modal"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Modal Body */}
        <div className="flex-1 overflow-y-auto p-6 sm:p-8 space-y-6 bg-surface-subtle/50">
          {isLoading ? (
            <div className="py-16 text-center">
              <Loader2 className="w-8 h-8 text-brand-forest animate-spin mx-auto mb-2" />
              <p className="text-muted-text text-sm font-medium">Fetching candidate record...</p>
            </div>
          ) : errorMessage && !detail ? (
            <div className="p-4 bg-rose-50 border border-rose-200 text-rose-800 rounded-xl text-sm">
              {errorMessage}
            </div>
          ) : detail ? (
            <>
              {/* Application Summary Cards */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-5 rounded-xl bg-white border border-border-neutral shadow-subtle">
                  <span className="text-xs font-bold uppercase text-muted-text tracking-wider flex items-center mb-1">
                    <Layers className="w-3.5 h-3.5 mr-1.5 text-brand-forest" /> Profile Type
                  </span>
                  <p className="text-lg font-display font-extrabold text-on-surface capitalize">
                    {detail.profile_type}
                  </p>
                </div>

                <div className="p-5 rounded-xl bg-white border border-border-neutral shadow-subtle">
                  <span className="text-xs font-bold uppercase text-muted-text tracking-wider flex items-center mb-1">
                    <Calendar className="w-3.5 h-3.5 mr-1.5 text-brand-forest" /> Area of Interest
                  </span>
                  <p className="text-lg font-display font-extrabold text-brand-forest">
                    {detail.interested_area}
                  </p>
                </div>
              </div>

              {/* Candidate Lifecycle Status Bar */}
              <div className="bg-white border border-border-neutral rounded-xl p-4 shadow-subtle">
                <span className="text-[11px] font-bold uppercase tracking-wider text-muted-text block mb-2.5">
                  Separated Lifecycle State Tracking
                </span>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
                  <div className="p-2.5 bg-surface-subtle rounded-lg border border-border-neutral">
                    <span className="text-[10px] text-muted-text block uppercase font-bold">Application</span>
                    <span className="text-xs font-bold text-on-surface mt-1 block">{detail.status}</span>
                  </div>
                  <div className="p-2.5 bg-surface-subtle rounded-lg border border-border-neutral">
                    <span className="text-[10px] text-muted-text block uppercase font-bold">Interview</span>
                    <span className="text-xs font-bold text-on-surface mt-1 block">
                      {detail.interview_status || 'NOT_INVITED'}
                    </span>
                  </div>
                  <div className="p-2.5 bg-surface-subtle rounded-lg border border-border-neutral">
                    <span className="text-[10px] text-muted-text block uppercase font-bold">Availability</span>
                    <span className="text-xs font-bold text-on-surface mt-1 block">
                      {detail.availability_status || 'PENDING'}
                    </span>
                  </div>
                  <div className="p-2.5 bg-surface-subtle rounded-lg border border-border-neutral">
                    <span className="text-[10px] text-muted-text block uppercase font-bold">Work Status</span>
                    <span className="text-xs font-bold text-on-surface mt-1 block">
                      {detail.work_status || 'NOT_ASSIGNED'}
                    </span>
                  </div>
                </div>
              </div>

              {/* Contact & Location Card */}
              <div className="bg-white border border-border-neutral rounded-xl p-6 shadow-subtle">
                <h4 className="text-xs font-bold uppercase tracking-wider text-muted-text mb-4 flex items-center border-b border-border-subtle pb-2">
                  <MapPin className="w-4 h-4 mr-2 text-brand-forest" /> Contact &amp; Location
                </h4>

                {/* Contact Identity */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 text-sm pb-4 border-b border-border-subtle">
                  <div>
                    <span className="text-xs text-muted-text block mb-1">Full Name</span>
                    <span className="font-bold text-on-surface text-base">
                      {detail.name}
                    </span>
                  </div>
                  <div>
                    <span className="text-xs text-muted-text block mb-1 flex items-center">
                      <Mail className="w-3 h-3 mr-1" /> Email Address
                    </span>
                    <a
                      href={`mailto:${detail.email}`}
                      className="font-semibold text-brand-forest hover:text-brand-dark hover:underline"
                    >
                      {detail.email}
                    </a>
                  </div>
                  <div>
                    <span className="text-xs text-muted-text block mb-1 flex items-center">
                      <Phone className="w-3 h-3 mr-1" /> Phone Number
                    </span>
                    <a
                      href={`tel:${detail.phone}`}
                      className="font-semibold text-on-surface hover:text-brand-forest"
                    >
                      {detail.phone}
                    </a>
                  </div>
                </div>

                {/* Location & Address Details */}
                <div className="pt-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm mb-3">
                    <div>
                      <span className="text-xs text-muted-text block mb-1">Address Line 1</span>
                      <span className="font-medium text-on-surface">
                        {detail.address_line1 || '—'}
                      </span>
                    </div>
                    <div>
                      <span className="text-xs text-muted-text block mb-1">Address Line 2</span>
                      <span className="font-medium text-on-surface">
                        {detail.address_line2 || '—'}
                      </span>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-sm">
                    <div>
                      <span className="text-xs text-muted-text block mb-1">City</span>
                      <span className="font-semibold text-on-surface">
                        {detail.city || '—'}
                      </span>
                    </div>
                    <div>
                      <span className="text-xs text-muted-text block mb-1">State</span>
                      <span className="font-semibold text-on-surface">
                        {detail.state || '—'}
                      </span>
                    </div>
                    <div>
                      <span className="text-xs text-muted-text block mb-1">Pincode</span>
                      <span className="font-mono font-semibold text-brand-forest">
                        {detail.pincode || '—'}
                      </span>
                    </div>
                    <div>
                      <span className="text-xs text-muted-text block mb-1">Country</span>
                      <span className="font-semibold text-on-surface">
                        {detail.country || 'India'}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Persona Specific Details Card */}
              {(detail.college || detail.department || detail.year_of_study) && (
                <div className="bg-white border border-border-neutral rounded-xl p-6 shadow-subtle">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-muted-text mb-4 flex items-center border-b border-border-subtle pb-2">
                    <GraduationCap className="w-4 h-4 mr-2 text-brand-forest" /> Academic Information
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 text-sm">
                    {detail.college && (
                      <div>
                        <span className="text-xs text-muted-text block mb-1">College / University</span>
                        <span className="font-semibold text-on-surface">
                          {detail.college}
                        </span>
                      </div>
                    )}
                    {detail.department && (
                      <div>
                        <span className="text-xs text-muted-text block mb-1">Department / Branch</span>
                        <span className="font-semibold text-on-surface">
                          {detail.department}
                        </span>
                      </div>
                    )}
                    {detail.year_of_study && (
                      <div>
                        <span className="text-xs text-muted-text block mb-1">Year of Study</span>
                        <span className="font-semibold text-on-surface">
                          {detail.year_of_study}
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {(detail.current_role || detail.experience || detail.expertise) && (
                <div className="bg-white border border-border-neutral rounded-xl p-6 shadow-subtle">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-muted-text mb-4 flex items-center border-b border-border-subtle pb-2">
                    <Briefcase className="w-4 h-4 mr-2 text-brand-forest" /> Professional Profile
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 text-sm">
                    {detail.current_role && (
                      <div>
                        <span className="text-xs text-muted-text block mb-1">Current Role</span>
                        <span className="font-semibold text-on-surface">
                          {detail.current_role}
                        </span>
                      </div>
                    )}
                    {detail.experience && (
                      <div>
                        <span className="text-xs text-muted-text block mb-1">Experience</span>
                        <span className="font-semibold text-on-surface">
                          {detail.experience}
                        </span>
                      </div>
                    )}
                    {detail.expertise && (
                      <div>
                        <span className="text-xs text-muted-text block mb-1">Core Domain</span>
                        <span className="font-semibold text-on-surface">
                          {detail.expertise}
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {(detail.institution_name || detail.training_requirement || detail.number_of_students) && (
                <div className="bg-white border border-border-neutral rounded-xl p-6 shadow-subtle">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-muted-text mb-4 flex items-center border-b border-border-subtle pb-2">
                    <Building className="w-4 h-4 mr-2 text-brand-forest" /> Institutional Partnership Details
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 text-sm">
                    {detail.institution_name && (
                      <div>
                        <span className="text-xs text-muted-text block mb-1">Organization Name</span>
                        <span className="font-semibold text-on-surface">
                          {detail.institution_name}
                        </span>
                      </div>
                    )}
                    {detail.contact_person && (
                      <div>
                        <span className="text-xs text-muted-text block mb-1">Representative</span>
                        <span className="font-semibold text-on-surface">
                          {detail.contact_person}
                        </span>
                      </div>
                    )}
                    {detail.number_of_students && (
                      <div>
                        <span className="text-xs text-muted-text block mb-1">Estimated Candidates</span>
                        <span className="font-semibold text-on-surface">
                          {detail.number_of_students}
                        </span>
                      </div>
                    )}
                    {detail.training_requirement && (
                      <div className="sm:col-span-2">
                        <span className="text-xs text-muted-text block mb-1">Requirements</span>
                        <p className="font-medium text-on-surface bg-surface-subtle p-3 rounded-lg border border-border-neutral text-sm leading-relaxed whitespace-pre-line">
                          {detail.training_requirement}
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Applicant Message / Remarks */}
              {detail.additional_information && (
                <div className="bg-white border border-border-neutral rounded-xl p-6 shadow-subtle">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-muted-text mb-2">
                    Applicant Message &amp; Remarks
                  </h4>
                  <p className="text-sm text-on-surface-variant whitespace-pre-line bg-surface-subtle p-3.5 rounded-lg border border-border-neutral leading-relaxed">
                    {detail.additional_information}
                  </p>
                </div>
              )}

              {/* Resume Document Card */}
              <div className="bg-white border border-border-neutral rounded-xl p-6 shadow-subtle">
                <h4 className="text-xs font-bold uppercase tracking-wider text-muted-text mb-4 flex items-center border-b border-border-subtle pb-2">
                  <FileText className="w-4 h-4 mr-2 text-brand-forest" /> Attached Resume
                </h4>

                {detail.has_resume ? (
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between p-4 bg-surface-leaf border border-border-neutral rounded-xl gap-4">
                    <div className="flex items-center space-x-3.5 min-w-0">
                      <div className="p-2.5 bg-white border border-border-neutral text-brand-forest rounded-lg shadow-subtle">
                        <FileText className="w-6 h-6" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-on-surface truncate">
                          {detail.resume_filename || 'Candidate Resume'}
                        </p>
                        <p className="text-xs text-muted-text mt-0.5">
                          {formatFileSize(detail.resume_size)} • Stored securely in PostgreSQL
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2.5 flex-shrink-0">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={handleViewResume}
                        leftIcon={<ExternalLink className="w-3.5 h-3.5" />}
                      >
                        View
                      </Button>
                      <Button
                        variant="primary"
                        size="sm"
                        onClick={handleDownloadResume}
                        leftIcon={<Download className="w-3.5 h-3.5" />}
                      >
                        Download
                      </Button>
                    </div>
                  </div>
                ) : (
                  <p className="text-xs text-muted-text italic">
                    No resume document was attached to this application.
                  </p>
                )}
              </div>

              {/* Status & Review Notes Section */}
              <div className="bg-white border border-border-neutral rounded-xl p-6 shadow-subtle">
                <h4 className="text-sm font-display font-bold text-on-surface mb-4">
                  Workflow Status &amp; Admin Notes
                </h4>

                <div className="space-y-4">
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-muted-text mb-1.5">
                      Application Status
                    </label>
                    <select
                      value={status}
                      onChange={(e) => setStatus(e.target.value)}
                      className="w-full sm:w-64 px-3.5 py-2.5 text-sm rounded-lg border border-border-neutral bg-surface-subtle text-on-surface font-semibold focus:outline-none focus:bg-white focus:border-brand-forest focus:ring-1 focus:ring-brand-forest transition-all"
                    >
                      <option value="NEW">New (Unreviewed)</option>
                      <option value="UNDER_REVIEW">Under Review</option>
                      <option value="SHORTLISTED">Shortlisted</option>
                      <option value="ACCEPTED">Accepted</option>
                      <option value="REJECTED">Rejected</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-muted-text mb-1.5">
                      Internal Evaluation Notes
                    </label>
                    <textarea
                      rows={3}
                      value={adminNotes}
                      onChange={(e) => setAdminNotes(e.target.value)}
                      placeholder="Add private candidate evaluation notes, interview remarks, or cohort tags..."
                      className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-border-neutral bg-surface-subtle text-on-surface placeholder:text-muted-text/60 focus:outline-none focus:bg-white focus:border-brand-forest focus:ring-1 focus:ring-brand-forest transition-all leading-relaxed"
                    />
                  </div>

                  {errorMessage && (
                    <div className="p-3 bg-rose-50 text-rose-800 text-xs rounded-lg flex items-center space-x-2 border border-rose-200">
                      <AlertCircle className="w-4 h-4 flex-shrink-0" />
                      <span>{errorMessage}</span>
                    </div>
                  )}

                  {saveSuccess && (
                    <div className="p-3 bg-surface-leaf text-brand-dark text-xs font-semibold rounded-lg flex items-center space-x-2 border border-brand-leaf/40">
                      <CheckCircle2 className="w-4 h-4 flex-shrink-0 text-brand-leaf" />
                      <span>Changes and workflow status saved to PostgreSQL!</span>
                    </div>
                  )}

                  <div className="flex justify-end pt-2">
                    <Button
                      variant="primary"
                      size="md"
                      onClick={handleSave}
                      isLoading={isSaving}
                      leftIcon={<Save className="w-4 h-4" />}
                    >
                      Save Changes
                    </Button>
                  </div>
                </div>
              </div>
            </>
          ) : null}
        </div>
      </div>

      {showOpportunityModal && detail && (
        <OpportunitySelectionModal
          candidate={detail}
          onClose={() => setShowOpportunityModal(false)}
          onInvitationSent={async () => {
            try {
              const fresh = await adminApi.getApplicationDetail(detail.id);
              setDetail(fresh);
              onApplicationUpdated(fresh);
            } catch {
              // Ignore
            }
          }}
        />
      )}
    </div>
  );
};
