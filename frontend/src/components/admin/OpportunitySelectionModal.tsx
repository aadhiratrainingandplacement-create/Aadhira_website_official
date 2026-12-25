import React, { useState, useEffect } from 'react';
import {
  X,
  User,
  Mail,
  Phone,
  Briefcase,
  MapPin,
  Send,
  ArrowLeft,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Sparkles,
  PlusCircle,
  FolderOpen,
} from 'lucide-react';
import { Button } from '../Button';
import { StatusBadge } from './StatusBadge';
import {
  adminApi,
  extractErrorMessage,
  type ApplicationDetail,
  type ApplicationListItem,
  type Project,
  type ProjectCreatePayload,
  type InvitationPreviewResponse,
  type CandidateInvitationResponse,
} from '../../services/adminApi';

interface OpportunitySelectionModalProps {
  candidate: ApplicationDetail | ApplicationListItem;
  onClose: () => void;
  onInvitationSent?: (invitation: CandidateInvitationResponse) => void;
}

type Step = 'SELECT_PROJECT' | 'PROJECT_FORM' | 'PREVIEW' | 'SUCCESS';

export const OpportunitySelectionModal: React.FC<OpportunitySelectionModalProps> = ({
  candidate,
  onClose,
  onInvitationSent,
}) => {
  const [step, setStep] = useState<Step>('SELECT_PROJECT');
  const [modeSelection, setModeSelection] = useState<'create' | 'existing'>('create');

  // Existing projects list
  const [projects, setProjects] = useState<Project[]>([]);
  const [isLoadingProjects, setIsLoadingProjects] = useState<boolean>(false);
  const [selectedProjectId, setSelectedProjectId] = useState<number | null>(null);

  // Project Form State
  const [projectName, setProjectName] = useState<string>('');
  const [institution, setInstitution] = useState<string>('');
  const [role, setRole] = useState<string>(
    ('current_role' in candidate && candidate.current_role) ||
    ('profile_type' in candidate && candidate.profile_type ? candidate.profile_type.replace(/_/g, ' ') : 'Trainer')
  );
  const [category, setCategory] = useState<string>(
    ('interest_category' in candidate && candidate.interest_category) || ''
  );
  const [domain, setDomain] = useState<string>(
    ('expertise' in candidate && candidate.expertise) ||
      ('interested_area' in candidate && candidate.interested_area) ||
      'Technical Training'
  );
  const [workDate, setWorkDate] = useState<string>('');
  const [toDate, setToDate] = useState<string>('');
  const [durationDays, setDurationDays] = useState<number>(1);
  const [workTime, setWorkTime] = useState<string>('09:30 AM');
  const [endTime, setEndTime] = useState<string>('04:30 PM');
  const [workMode, setWorkMode] = useState<string>('OFFLINE');
  const [location, setLocation] = useState<string>(
    ('city' in candidate && candidate.city) ? `${candidate.city}` : ''
  );
  const [venue, setVenue] = useState<string>('');
  const [trainersRequired, setTrainersRequired] = useState<number>(1);
  const [requirements, setRequirements] = useState<string>('');
  const [adminNotes, setAdminNotes] = useState<string>('');

  // Invitation Preview State
  const [previewData, setPreviewData] = useState<InvitationPreviewResponse | null>(null);
  const [isLoadingPreview, setIsLoadingPreview] = useState<boolean>(false);

  // Send State
  const [isSending, setIsSending] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [sentResult, setSentResult] = useState<CandidateInvitationResponse | null>(null);

  // Form Validation Errors
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    // Fetch available projects
    setIsLoadingProjects(true);
    adminApi
      .getProjects({ pageSize: 50 })
      .then((res) => {
        setProjects(res.items);
      })
      .catch(() => {
        // Non-fatal
      })
      .finally(() => {
        setIsLoadingProjects(false);
      });
  }, []);

  const validateProjectForm = (): boolean => {
    const errors: Record<string, string> = {};
    if (!projectName.trim()) errors.projectName = 'Project Name is required';
    if (!institution.trim()) errors.institution = 'Institution / College name is required';
    if (!domain.trim()) errors.domain = 'Domain is required';
    if (!workDate.trim()) errors.workDate = 'From Date is required';
    if (!workTime.trim()) errors.workTime = 'Start Time is required';
    if (!workMode.trim()) errors.workMode = 'Work Mode is required';

    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleGeneratePreview = async () => {
    setErrorMessage(null);

    let projectPayload: ProjectCreatePayload | undefined = undefined;
    let projId: number | undefined = undefined;

    if (modeSelection === 'existing' && selectedProjectId) {
      projId = selectedProjectId;
    } else {
      if (!validateProjectForm()) return;
      projectPayload = {
        name: projectName.trim(),
        institution: institution.trim(),
        role: role.trim() || undefined,
        category: category.trim() || undefined,
        domain: domain.trim(),
        work_date: workDate.trim(),
        to_date: toDate.trim() || undefined,
        duration_days: durationDays || 1,
        work_time: workTime.trim(),
        start_time: workTime.trim(),
        end_time: endTime.trim() || undefined,
        mode: workMode.trim(),
        location: location.trim() || undefined,
        venue: venue.trim() || undefined,
        trainers_required: trainersRequired,
        requirements: requirements.trim() || undefined,
        admin_notes: adminNotes.trim() || undefined,
      };
    }

    setIsLoadingPreview(true);
    try {
      const preview = await adminApi.previewInvitation({
        application_id: candidate.id,
        candidate_id: candidate.id,
        project_id: projId,
        project_data: projectPayload,
      });
      setPreviewData(preview);
      setStep('PREVIEW');
    } catch (err: unknown) {
      setErrorMessage(extractErrorMessage(err, 'Failed to generate preview.'));
    } finally {
      setIsLoadingPreview(false);
    }
  };

  const handleConfirmSendInvitation = async () => {
    setErrorMessage(null);
    setIsSending(true);

    let projectPayload: ProjectCreatePayload | undefined = undefined;
    let projId: number | undefined = undefined;

    if (modeSelection === 'existing' && selectedProjectId) {
      projId = selectedProjectId;
    } else {
      projectPayload = {
        name: projectName.trim(),
        institution: institution.trim(),
        role: role.trim() || undefined,
        category: category.trim() || undefined,
        domain: domain.trim(),
        work_date: workDate.trim(),
        to_date: toDate.trim() || undefined,
        duration_days: durationDays || 1,
        work_time: workTime.trim(),
        start_time: workTime.trim(),
        end_time: endTime.trim() || undefined,
        mode: workMode.trim(),
        location: location.trim() || undefined,
        venue: venue.trim() || undefined,
        trainers_required: trainersRequired,
        requirements: requirements.trim() || undefined,
        admin_notes: adminNotes.trim() || undefined,
      };
    }

    try {
      const res = await adminApi.createInvitation({
        application_id: candidate.id,
        candidate_id: candidate.id,
        project_id: projId,
        project_data: projectPayload,
      });

      setSentResult(res);
      setStep('SUCCESS');
      if (onInvitationSent) {
        onInvitationSent(res);
      }
    } catch (err: unknown) {
      setErrorMessage(extractErrorMessage(err, 'Failed to send opportunity invitation.'));
    } finally {
      setIsSending(false);
    }
  };

  const candidateLocation =
    ('city' in candidate && candidate.city)
      ? `${candidate.city}${candidate.state ? `, ${candidate.state}` : ''}`
      : 'Location Not Specified';

  const candidateDomain =
    ('expertise' in candidate && candidate.expertise) ||
    ('interested_area' in candidate && candidate.interested_area) ||
    'Trainer / Technical';

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-brand-teal-dark/70 backdrop-blur-sm flex items-center justify-center p-4 sm:p-6 animate-fade-in">
      <div className="bg-white w-full max-w-3xl rounded-2xl shadow-2xl border border-brand-teal/20 overflow-hidden flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="bg-gradient-to-r from-brand-forest via-brand-teal to-brand-dark px-6 py-5 text-white flex items-center justify-between flex-shrink-0">
          <div className="flex items-center space-x-3">
            <div className="p-2 bg-white/10 rounded-xl border border-white/20 text-brand-leaf-light">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-lg font-display font-extrabold tracking-tight">
                Select for Work Opportunity
              </h3>
              <p className="text-xs text-white/80">
                Phase 2 Candidate Invitation &amp; Availability Workflow
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-white/70 hover:text-white hover:bg-white/10 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Step Progress Indicators */}
        <div className="bg-surface-subtle px-6 py-3 border-b border-border-neutral flex items-center justify-between text-xs font-semibold">
          <div className="flex items-center space-x-2">
            <span
              className={`w-6 h-6 rounded-full flex items-center justify-center text-xs ${
                step === 'SELECT_PROJECT' || step === 'PROJECT_FORM'
                  ? 'bg-brand-forest text-white'
                  : 'bg-surface-leaf text-brand-forest border border-brand-leaf/40'
              }`}
            >
              1
            </span>
            <span className="text-on-surface">Candidate &amp; Requirement</span>
          </div>
          <div className="w-8 h-0.5 bg-border-neutral" />
          <div className="flex items-center space-x-2">
            <span
              className={`w-6 h-6 rounded-full flex items-center justify-center text-xs ${
                step === 'PREVIEW'
                  ? 'bg-brand-forest text-white'
                  : step === 'SUCCESS'
                  ? 'bg-surface-leaf text-brand-forest border border-brand-leaf/40'
                  : 'bg-muted-text/20 text-muted-text'
              }`}
            >
              2
            </span>
            <span className={step === 'PREVIEW' ? 'text-on-surface' : 'text-muted-text'}>
              Preview Invitation
            </span>
          </div>
          <div className="w-8 h-0.5 bg-border-neutral" />
          <div className="flex items-center space-x-2">
            <span
              className={`w-6 h-6 rounded-full flex items-center justify-center text-xs ${
                step === 'SUCCESS'
                  ? 'bg-brand-forest text-white'
                  : 'bg-muted-text/20 text-muted-text'
              }`}
            >
              3
            </span>
            <span className={step === 'SUCCESS' ? 'text-on-surface' : 'text-muted-text'}>
              Confirmation
            </span>
          </div>
        </div>

        {/* Modal Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {errorMessage && (
            <div className="p-4 bg-rose-50 text-rose-800 text-xs font-medium rounded-xl border border-rose-200 flex items-start space-x-2.5 animate-shake">
              <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
              <div className="flex-1">
                <span className="font-bold">Error: </span>
                {extractErrorMessage(errorMessage)}
              </div>
            </div>
          )}

          {/* STEP 1: Candidate Info & Work Requirements */}
          {(step === 'SELECT_PROJECT' || step === 'PROJECT_FORM') && (
            <div className="space-y-6">
              {/* Step 1: Candidate Information Display */}
              <div className="bg-surface-leaf/40 border border-brand-leaf/30 rounded-xl p-4.5">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-brand-forest flex items-center gap-1.5">
                    <User className="w-3.5 h-3.5" />
                    Selected Candidate Information
                  </span>
                  <StatusBadge status={candidate.status} type="application" />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3.5 text-xs">
                  <div>
                    <span className="text-muted-text block text-[10px] uppercase font-bold">
                      Full Name
                    </span>
                    <span className="font-bold text-on-surface text-sm">{candidate.name}</span>
                  </div>
                  <div>
                    <span className="text-muted-text block text-[10px] uppercase font-bold">
                      Email Address
                    </span>
                    <span className="font-medium text-on-surface flex items-center gap-1 mt-0.5">
                      <Mail className="w-3 h-3 text-muted-text" /> {candidate.email}
                    </span>
                  </div>
                  <div>
                    <span className="text-muted-text block text-[10px] uppercase font-bold">
                      Phone Number
                    </span>
                    <span className="font-medium text-on-surface flex items-center gap-1 mt-0.5">
                      <Phone className="w-3 h-3 text-muted-text" /> {candidate.phone}
                    </span>
                  </div>
                  <div>
                    <span className="text-muted-text block text-[10px] uppercase font-bold">
                      Domain / Specialization
                    </span>
                    <span className="font-semibold text-brand-forest flex items-center gap-1 mt-0.5">
                      <Briefcase className="w-3 h-3" /> {candidateDomain}
                    </span>
                  </div>
                  <div>
                    <span className="text-muted-text block text-[10px] uppercase font-bold">
                      Location
                    </span>
                    <span className="font-medium text-on-surface flex items-center gap-1 mt-0.5">
                      <MapPin className="w-3 h-3 text-muted-text" /> {candidateLocation}
                    </span>
                  </div>
                  <div>
                    <span className="text-muted-text block text-[10px] uppercase font-bold">
                      Profile Type
                    </span>
                    <span className="font-medium text-on-surface mt-0.5 capitalize">
                      {candidate.profile_type?.replace(/_/g, ' ')}
                    </span>
                  </div>
                </div>
              </div>

              {/* Requirement Source Selection */}
              <div className="space-y-3">
                <label className="block text-xs font-bold uppercase tracking-wider text-muted-text">
                  Project Requirement Source
                </label>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      setModeSelection('create');
                      setSelectedProjectId(null);
                    }}
                    className={`p-3.5 rounded-xl border text-left flex items-start space-x-3 transition-all ${
                      modeSelection === 'create'
                        ? 'border-brand-forest bg-surface-leaf/30 shadow-subtle'
                        : 'border-border-neutral hover:bg-surface-subtle'
                    }`}
                  >
                    <PlusCircle
                      className={`w-4 h-4 mt-0.5 ${
                        modeSelection === 'create' ? 'text-brand-forest' : 'text-muted-text'
                      }`}
                    />
                    <div>
                      <span className="text-xs font-bold text-on-surface block">
                        Create New Project / Requirement
                      </span>
                      <span className="text-[11px] text-muted-text mt-0.5 block">
                        Specify institutional details, domain, date and time
                      </span>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setModeSelection('existing')}
                    className={`p-3.5 rounded-xl border text-left flex items-start space-x-3 transition-all ${
                      modeSelection === 'existing'
                        ? 'border-brand-forest bg-surface-leaf/30 shadow-subtle'
                        : 'border-border-neutral hover:bg-surface-subtle'
                    }`}
                  >
                    <FolderOpen
                      className={`w-4 h-4 mt-0.5 ${
                        modeSelection === 'existing' ? 'text-brand-forest' : 'text-muted-text'
                      }`}
                    />
                    <div>
                      <span className="text-xs font-bold text-on-surface block">
                        Select Existing Project
                      </span>
                      <span className="text-[11px] text-muted-text mt-0.5 block">
                        Choose from saved institutional engagements
                      </span>
                    </div>
                  </button>
                </div>
              </div>

              {/* Mode: Existing Project Selection */}
              {modeSelection === 'existing' && (
                <div className="space-y-3 p-4 bg-surface-subtle border border-border-neutral rounded-xl">
                  <label className="block text-xs font-bold uppercase tracking-wider text-muted-text">
                    Choose Active Project *
                  </label>
                  {isLoadingProjects ? (
                    <div className="text-xs text-muted-text flex items-center gap-2 py-2">
                      <Loader2 className="w-4 h-4 animate-spin text-brand-forest" />
                      Loading projects...
                    </div>
                  ) : projects.length === 0 ? (
                    <p className="text-xs text-muted-text italic">
                      No saved projects found. Please select &quot;Create New Project&quot; above.
                    </p>
                  ) : (
                    <select
                      value={selectedProjectId || ''}
                      onChange={(e) => {
                        const val = parseInt(e.target.value, 10);
                        setSelectedProjectId(isNaN(val) ? null : val);
                      }}
                      className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-border-neutral bg-white text-on-surface focus:outline-none focus:border-brand-forest focus:ring-1 focus:ring-brand-forest font-medium"
                    >
                      <option value="">-- Select a project --</option>
                      {projects.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name} — {p.institution} ({p.domain} • {p.work_date})
                        </option>
                      ))}
                    </select>
                  )}
                </div>
              )}

              {/* Mode: New Project Form */}
              {modeSelection === 'create' && (
                <div className="space-y-4 pt-2">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {/* Project Name */}
                    <div>
                      <label className="block text-xs font-bold uppercase tracking-wider text-muted-text mb-1">
                        Project Name *
                      </label>
                      <input
                        type="text"
                        value={projectName}
                        onChange={(e) => setProjectName(e.target.value)}
                        placeholder="e.g. Fullstack Java Placement Boot Camp"
                        className={`w-full px-3.5 py-2.5 text-sm rounded-lg border bg-surface-subtle text-on-surface focus:outline-none focus:bg-white focus:border-brand-forest focus:ring-1 focus:ring-brand-forest ${
                          formErrors.projectName ? 'border-rose-400 bg-rose-50' : 'border-border-neutral'
                        }`}
                      />
                      {formErrors.projectName && (
                        <p className="text-[11px] text-rose-600 mt-1">{formErrors.projectName}</p>
                      )}
                    </div>

                    {/* Institution */}
                    <div>
                      <label className="block text-xs font-bold uppercase tracking-wider text-muted-text mb-1">
                        Institution / College Name *
                      </label>
                      <input
                        type="text"
                        value={institution}
                        onChange={(e) => setInstitution(e.target.value)}
                        placeholder="e.g. PSGiTech / PSG College of Technology"
                        className={`w-full px-3.5 py-2.5 text-sm rounded-lg border bg-surface-subtle text-on-surface focus:outline-none focus:bg-white focus:border-brand-forest focus:ring-1 focus:ring-brand-forest ${
                          formErrors.institution ? 'border-rose-400 bg-rose-50' : 'border-border-neutral'
                        }`}
                      />
                      {formErrors.institution && (
                        <p className="text-[11px] text-rose-600 mt-1">{formErrors.institution}</p>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {/* Role */}
                    <div>
                      <label className="block text-xs font-bold uppercase tracking-wider text-muted-text mb-1">
                        Opportunity Role
                      </label>
                      <input
                        type="text"
                        value={role}
                        onChange={(e) => setRole(e.target.value)}
                        placeholder="e.g. Technical Trainer, Faculty Lead"
                        className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-border-neutral bg-surface-subtle text-on-surface focus:outline-none focus:bg-white focus:border-brand-forest focus:ring-1 focus:ring-brand-forest"
                      />
                    </div>

                    {/* Category */}
                    <div>
                      <label className="block text-xs font-bold uppercase tracking-wider text-muted-text mb-1">
                        Domain Category
                      </label>
                      <input
                        type="text"
                        value={category}
                        onChange={(e) => setCategory(e.target.value)}
                        placeholder="e.g. Technology, Core Engineering"
                        className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-border-neutral bg-surface-subtle text-on-surface focus:outline-none focus:bg-white focus:border-brand-forest focus:ring-1 focus:ring-brand-forest"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {/* Domain */}
                    <div>
                      <label className="block text-xs font-bold uppercase tracking-wider text-muted-text mb-1">
                        Domain / Specialization *
                      </label>
                      <input
                        type="text"
                        value={domain}
                        onChange={(e) => setDomain(e.target.value)}
                        placeholder="e.g. Java, Python, Aptitude"
                        className={`w-full px-3.5 py-2.5 text-sm rounded-lg border bg-surface-subtle text-on-surface focus:outline-none focus:bg-white focus:border-brand-forest focus:ring-1 focus:ring-brand-forest ${
                          formErrors.domain ? 'border-rose-400 bg-rose-50' : 'border-border-neutral'
                        }`}
                      />
                      {formErrors.domain && (
                        <p className="text-[11px] text-rose-600 mt-1">{formErrors.domain}</p>
                      )}
                    </div>

                    {/* Mode */}
                    <div>
                      <label className="block text-xs font-bold uppercase tracking-wider text-muted-text mb-1">
                        Mode *
                      </label>
                      <select
                        value={workMode}
                        onChange={(e) => setWorkMode(e.target.value)}
                        className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-border-neutral bg-surface-subtle text-on-surface font-semibold focus:outline-none focus:bg-white focus:border-brand-forest focus:ring-1 focus:ring-brand-forest"
                      >
                        <option value="OFFLINE">Offline (In-Person)</option>
                        <option value="ONLINE">Online (Virtual)</option>
                        <option value="HYBRID">Hybrid</option>
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    {/* From Date */}
                    <div>
                      <label className="block text-xs font-bold uppercase tracking-wider text-muted-text mb-1">
                        From Date *
                      </label>
                      <input
                        type="date"
                        value={workDate}
                        onChange={(e) => setWorkDate(e.target.value)}
                        className={`w-full px-3.5 py-2.5 text-sm rounded-lg border bg-surface-subtle text-on-surface focus:outline-none focus:bg-white focus:border-brand-forest focus:ring-1 focus:ring-brand-forest ${
                          formErrors.workDate ? 'border-rose-400 bg-rose-50' : 'border-border-neutral'
                        }`}
                      />
                      {formErrors.workDate && (
                        <p className="text-[11px] text-rose-600 mt-1">{formErrors.workDate}</p>
                      )}
                    </div>

                    {/* To Date */}
                    <div>
                      <label className="block text-xs font-bold uppercase tracking-wider text-muted-text mb-1">
                        To Date
                      </label>
                      <input
                        type="date"
                        value={toDate}
                        onChange={(e) => setToDate(e.target.value)}
                        className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-border-neutral bg-surface-subtle text-on-surface focus:outline-none focus:bg-white focus:border-brand-forest focus:ring-1 focus:ring-brand-forest"
                      />
                    </div>

                    {/* Duration Days */}
                    <div>
                      <label className="block text-xs font-bold uppercase tracking-wider text-muted-text mb-1">
                        Duration (Days)
                      </label>
                      <input
                        type="number"
                        min="1"
                        max="365"
                        value={durationDays}
                        onChange={(e) => setDurationDays(parseInt(e.target.value, 10) || 1)}
                        className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-border-neutral bg-surface-subtle text-on-surface focus:outline-none focus:bg-white focus:border-brand-forest focus:ring-1 focus:ring-brand-forest"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {/* Start Time */}
                    <div>
                      <label className="block text-xs font-bold uppercase tracking-wider text-muted-text mb-1">
                        Start Time *
                      </label>
                      <input
                        type="text"
                        value={workTime}
                        onChange={(e) => setWorkTime(e.target.value)}
                        placeholder="e.g. 09:30 AM"
                        className={`w-full px-3.5 py-2.5 text-sm rounded-lg border bg-surface-subtle text-on-surface focus:outline-none focus:bg-white focus:border-brand-forest focus:ring-1 focus:ring-brand-forest ${
                          formErrors.workTime ? 'border-rose-400 bg-rose-50' : 'border-border-neutral'
                        }`}
                      />
                      {formErrors.workTime && (
                        <p className="text-[11px] text-rose-600 mt-1">{formErrors.workTime}</p>
                      )}
                    </div>

                    {/* End Time */}
                    <div>
                      <label className="block text-xs font-bold uppercase tracking-wider text-muted-text mb-1">
                        End Time
                      </label>
                      <input
                        type="text"
                        value={endTime}
                        onChange={(e) => setEndTime(e.target.value)}
                        placeholder="e.g. 04:30 PM"
                        className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-border-neutral bg-surface-subtle text-on-surface focus:outline-none focus:bg-white focus:border-brand-forest focus:ring-1 focus:ring-brand-forest"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {/* Location */}
                    <div>
                      <label className="block text-xs font-bold uppercase tracking-wider text-muted-text mb-1">
                        City / Region Location
                      </label>
                      <input
                        type="text"
                        value={location}
                        onChange={(e) => setLocation(e.target.value)}
                        placeholder="e.g. Coimbatore, Tamil Nadu"
                        className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-border-neutral bg-surface-subtle text-on-surface focus:outline-none focus:bg-white focus:border-brand-forest focus:ring-1 focus:ring-brand-forest"
                      />
                    </div>

                    {/* Venue */}
                    <div>
                      <label className="block text-xs font-bold uppercase tracking-wider text-muted-text mb-1">
                        Campus Venue / Hall
                      </label>
                      <input
                        type="text"
                        value={venue}
                        onChange={(e) => setVenue(e.target.value)}
                        placeholder="e.g. CSE Seminar Hall 3, Block B"
                        className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-border-neutral bg-surface-subtle text-on-surface focus:outline-none focus:bg-white focus:border-brand-forest focus:ring-1 focus:ring-brand-forest"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    {/* Number of Trainers */}
                    <div>
                      <label className="block text-xs font-bold uppercase tracking-wider text-muted-text mb-1">
                        Trainers Required
                      </label>
                      <input
                        type="number"
                        min="1"
                        max="50"
                        value={trainersRequired}
                        onChange={(e) => setTrainersRequired(parseInt(e.target.value, 10) || 1)}
                        className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-border-neutral bg-surface-subtle text-on-surface focus:outline-none focus:bg-white focus:border-brand-forest focus:ring-1 focus:ring-brand-forest"
                      />
                    </div>

                    {/* Requirements */}
                    <div className="sm:col-span-2">
                      <label className="block text-xs font-bold uppercase tracking-wider text-muted-text mb-1">
                        Requirements / Curriculum Focus
                      </label>
                      <input
                        type="text"
                        value={requirements}
                        onChange={(e) => setRequirements(e.target.value)}
                        placeholder="e.g. Hands-on Spring Boot, Microservices & JPA with live coding exercises"
                        className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-border-neutral bg-surface-subtle text-on-surface focus:outline-none focus:bg-white focus:border-brand-forest focus:ring-1 focus:ring-brand-forest"
                      />
                    </div>
                  </div>

                  {/* Admin Notes */}
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-muted-text mb-1">
                      Admin Notes (Internal)
                    </label>
                    <textarea
                      rows={2}
                      value={adminNotes}
                      onChange={(e) => setAdminNotes(e.target.value)}
                      placeholder="Internal coordinator notes for candidate deployment..."
                      className="w-full px-3.5 py-2 text-sm rounded-lg border border-border-neutral bg-surface-subtle text-on-surface focus:outline-none focus:bg-white focus:border-brand-forest focus:ring-1 focus:ring-brand-forest"
                    />
                  </div>
                </div>
              )}
            </div>
          )}

          {/* STEP 2: Preview Invitation Email */}
          {step === 'PREVIEW' && previewData && (
            <div className="space-y-5">
              <div className="p-4 bg-surface-subtle border border-border-neutral rounded-xl flex items-center justify-between">
                <div>
                  <h4 className="text-sm font-display font-bold text-on-surface">
                    Email Invitation Preview
                  </h4>
                  <p className="text-xs text-muted-text mt-0.5">
                    Verify the content below before issuing the candidate availability invitation.
                  </p>
                </div>
                <div className="text-right">
                  <span className="text-[11px] font-mono font-bold text-brand-forest bg-surface-leaf px-2.5 py-1 rounded-md border border-brand-leaf/40">
                    Recipient: {previewData.candidate_email}
                  </span>
                </div>
              </div>

              {/* Subject */}
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-muted-text mb-1">
                  Email Subject
                </label>
                <div className="px-3.5 py-2 bg-white border border-border-neutral rounded-lg text-sm font-bold text-on-surface shadow-subtle">
                  {previewData.subject || (previewData as any).email_subject}
                </div>
              </div>

              {/* Email Body Card */}
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-muted-text mb-1">
                  Email Body (Generated Output)
                </label>
                <div className="p-5 bg-white border border-border-neutral rounded-xl font-mono text-xs leading-relaxed text-on-surface whitespace-pre-wrap shadow-subtle">
                  {previewData.email_body}
                </div>
              </div>

              {/* Action Buttons Mockup */}
              <div className="p-4 bg-surface-leaf/30 border border-brand-leaf/30 rounded-xl space-y-3">
                <span className="text-[11px] font-bold uppercase tracking-wider text-brand-forest block">
                  Interactive Candidate Action Links (Embedded in Email):
                </span>
                <div className="flex flex-wrap gap-3">
                  <span className="inline-flex items-center px-4 py-2 rounded-lg bg-emerald-600 text-white font-bold text-xs shadow-sm">
                    [ YES, I AM AVAILABLE ]
                  </span>
                  <span className="inline-flex items-center px-4 py-2 rounded-lg bg-rose-600 text-white font-bold text-xs shadow-sm">
                    [ NO, I AM NOT AVAILABLE ]
                  </span>
                </div>
                <p className="text-[11px] text-muted-text italic">
                  Cryptographically secured single-purpose tokens have been generated for instant public verification.
                </p>
              </div>
            </div>
          )}

          {/* STEP 3: Success Confirmation */}
          {step === 'SUCCESS' && sentResult && (
            <div className="text-center py-6 space-y-5 animate-fade-in">
              <div className="w-16 h-16 rounded-full bg-surface-leaf border-2 border-brand-leaf text-brand-forest flex items-center justify-center mx-auto shadow-md">
                <CheckCircle2 className="w-9 h-9" />
              </div>

              <div>
                <h3 className="text-xl font-display font-bold text-on-surface">
                  Invitation Sent Successfully!
                </h3>
                <p className="text-xs text-muted-text mt-1 max-w-md mx-auto">
                  The opportunity invitation has been created and availability tracking is now active.
                </p>
              </div>

              {/* Invitation Summary Badge Grid */}
              <div className="bg-surface-subtle border border-border-neutral rounded-xl p-5 max-w-lg mx-auto text-left space-y-3 text-xs">
                <div className="flex justify-between py-1.5 border-b border-border-subtle">
                  <span className="text-muted-text font-medium">Invitation ID</span>
                  <span className="font-mono font-bold text-on-surface">#{sentResult.id}</span>
                </div>
                <div className="flex justify-between py-1.5 border-b border-border-subtle">
                  <span className="text-muted-text font-medium">Candidate</span>
                  <span className="font-bold text-on-surface">{sentResult.candidate_name}</span>
                </div>
                <div className="flex justify-between py-1.5 border-b border-border-subtle">
                  <span className="text-muted-text font-medium">Project</span>
                  <span className="font-semibold text-on-surface">{sentResult.project_name}</span>
                </div>
                <div className="flex justify-between py-1.5 border-b border-border-subtle">
                  <span className="text-muted-text font-medium">Work Schedule</span>
                  <span className="font-semibold text-brand-forest">
                    {sentResult.work_date} ({sentResult.work_time})
                  </span>
                </div>
                <div className="flex justify-between py-1.5 border-b border-border-subtle">
                  <span className="text-muted-text font-medium">Invitation Status</span>
                  <StatusBadge status={sentResult.invitation_status} />
                </div>
                <div className="flex justify-between py-1.5">
                  <span className="text-muted-text font-medium">Availability Status</span>
                  <StatusBadge status={sentResult.availability_status} />
                </div>
              </div>

              {(sentResult.email_delivery_message || (sentResult as any).email_notice) && (
                <div className="p-3 bg-amber-50 text-amber-800 text-xs rounded-lg max-w-lg mx-auto border border-amber-200">
                  <span className="font-bold">Email Notice: </span>
                  {sentResult.email_delivery_message || (sentResult as any).email_notice}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Modal Footer Actions */}
        <div className="bg-surface-subtle px-6 py-4 border-t border-border-neutral flex items-center justify-between flex-shrink-0">
          {step === 'SELECT_PROJECT' || step === 'PROJECT_FORM' ? (
            <>
              <Button variant="ghost" size="md" onClick={onClose}>
                Cancel
              </Button>
              <Button
                variant="primary"
                size="md"
                onClick={handleGeneratePreview}
                isLoading={isLoadingPreview}
                leftIcon={<Sparkles className="w-4 h-4" />}
              >
                Preview Invitation
              </Button>
            </>
          ) : step === 'PREVIEW' ? (
            <>
              <Button
                variant="outline"
                size="md"
                onClick={() => setStep('SELECT_PROJECT')}
                disabled={isSending}
                leftIcon={<ArrowLeft className="w-4 h-4" />}
              >
                Back
              </Button>
              <Button
                variant="primary"
                size="md"
                onClick={handleConfirmSendInvitation}
                isLoading={isSending}
                leftIcon={<Send className="w-4 h-4" />}
              >
                Send Invitation
              </Button>
            </>
          ) : (
            <div className="w-full flex justify-end">
              <Button variant="primary" size="md" onClick={onClose}>
                Done
              </Button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
