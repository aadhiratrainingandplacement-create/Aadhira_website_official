import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  X,
  UserCheck,
  CheckCircle2,
  AlertCircle,
  Clock,
  MapPin,
  Building2,
  Calendar,
  Send,
  Loader2,
  FileText,
  Users,
  Trophy,
  Briefcase,
} from 'lucide-react';
import {
  adminApi,
  type CandidateRankingItem,
  type CandidateSelectionEligibilityResponse,
  type ProjectCapacitySummary,
  type ProjectAllocationResponse,
} from '../../services/adminApi';

interface CandidateSelectionModalProps {
  candidate: CandidateRankingItem;
  onClose: () => void;
  onSuccess: () => void;
}

export const CandidateSelectionModal: React.FC<CandidateSelectionModalProps> = ({
  candidate,
  onClose,
  onSuccess,
}) => {
  const navigate = useNavigate();
  const [eligibility, setEligibility] = useState<CandidateSelectionEligibilityResponse | null>(null);
  const [capacity, setCapacity] = useState<ProjectCapacitySummary | null>(null);
  const [adminNotes, setAdminNotes] = useState<string>('');
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [allocationResult, setAllocationResult] = useState<ProjectAllocationResponse | null>(null);

  const projectId = candidate.project_id;

  useEffect(() => {
    let isMounted = true;

    const fetchVerification = async () => {
      if (!projectId) {
        setIsLoading(false);
        setErrorMsg('Candidate is not associated with a specific project.');
        return;
      }

      setIsLoading(true);
      setErrorMsg(null);

      try {
        const [eligRes, capRes] = await Promise.all([
          adminApi.checkCandidateEligibility(projectId, candidate.application_id),
          adminApi.getProjectCapacity(projectId),
        ]);

        if (isMounted) {
          setEligibility(eligRes);
          setCapacity(capRes);
        }
      } catch (err: unknown) {
        if (isMounted) {
          setErrorMsg(err instanceof Error ? err.message : 'Failed to verify selection eligibility.');
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };

    fetchVerification();

    return () => {
      isMounted = false;
    };
  }, [projectId, candidate.application_id]);

  const handleConfirmSelection = async () => {
    if (!projectId) return;

    setIsSubmitting(true);
    setErrorMsg(null);

    try {
      const result = await adminApi.selectCandidate(
        projectId,
        candidate.application_id,
        adminNotes.trim() || undefined
      );
      setAllocationResult(result);
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to execute candidate selection.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleFinish = () => {
    onSuccess();
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-2xl w-full overflow-hidden shadow-2xl border border-border-neutral animate-scale-up">
        {/* Header */}
        <div className="bg-linear-to-r from-brand-forest to-slate-900 text-white p-6 relative">
          <button
            onClick={onClose}
            className="absolute top-5 right-5 text-slate-300 hover:text-white p-1 rounded-lg hover:bg-white/10 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>

          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-200 border border-emerald-400/30 text-xs font-extrabold uppercase tracking-wider mb-2">
            <UserCheck className="w-3.5 h-3.5" />
            <span>Phase 7 Final Selection</span>
          </div>

          <h2 className="text-xl font-black text-white">
            Candidate Selection &amp; Project Allocation
          </h2>
          <p className="text-xs text-slate-300 mt-1">
            Review candidate eligibility and explicitly confirm project assignment.
          </p>
        </div>

        {/* Content Body */}
        <div className="p-6 space-y-6 max-h-[75vh] overflow-y-auto">
          {/* Loading State */}
          {isLoading && (
            <div className="py-12 flex flex-col items-center justify-center space-y-3">
              <Loader2 className="w-8 h-8 text-brand-forest animate-spin" />
              <p className="text-xs text-muted-text font-bold uppercase tracking-wider">
                Verifying Authoritative Selection Criteria...
              </p>
            </div>
          )}

          {/* Success State */}
          {!isLoading && allocationResult && (
            <div className="py-6 text-center space-y-5 animate-fade-in">
              <div className="w-16 h-16 rounded-full bg-emerald-50 border-2 border-emerald-300 flex items-center justify-center mx-auto text-emerald-600 shadow-sm">
                <CheckCircle2 className="w-9 h-9" />
              </div>

              <div>
                <h3 className="text-lg font-black text-on-surface">
                  Candidate Successfully Selected &amp; Allocated!
                </h3>
                <p className="text-xs text-muted-text mt-1 max-w-md mx-auto">
                  <strong>{allocationResult.candidate_name}</strong> has been allocated to{' '}
                  <strong>{allocationResult.project_name}</strong> with work status{' '}
                  <span className="font-mono font-bold text-emerald-700">SELECTED</span>.
                </p>
              </div>

              {/* Notification status card */}
              <div
                className={`p-4 rounded-xl border text-xs text-left max-w-lg mx-auto ${
                  allocationResult.email_sent_successfully
                    ? 'bg-emerald-50/60 border-emerald-200 text-emerald-900'
                    : 'bg-amber-50/60 border-amber-200 text-amber-900'
                }`}
              >
                <div className="flex items-start gap-2.5">
                  <Send className="w-4 h-4 mt-0.5 shrink-0 text-brand-forest" />
                  <div>
                    <span className="font-bold">Selection Email Notice:</span>
                    <p className="mt-0.5 text-[11px] leading-relaxed">
                      {allocationResult.email_delivery_message ||
                        'Selection confirmation notification dispatched to candidate.'}
                    </p>
                  </div>
                </div>
              </div>

              <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
                <button
                  onClick={handleFinish}
                  className="px-5 py-2.5 rounded-xl border border-border-neutral bg-white hover:bg-surface-subtle text-slate-700 font-bold text-xs shadow-xs transition-all"
                >
                  Return to Rankings
                </button>
                <button
                  onClick={() => {
                    handleFinish();
                    navigate('/admin/work-management');
                  }}
                  className="px-5 py-2.5 rounded-xl bg-brand-forest text-white font-bold text-xs shadow-md hover:bg-brand-forest/90 transition-all flex items-center gap-1.5"
                >
                  <Briefcase className="w-3.5 h-3.5" />
                  <span>Open Work Execution</span>
                </button>
              </div>
            </div>
          )}

          {/* Form / Verification View */}
          {!isLoading && !allocationResult && (
            <>
              {/* Error Banner */}
              {errorMsg && (
                <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-start gap-2 animate-shake">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
                  <div>
                    <span className="font-bold">Selection Blocked:</span>
                    <p className="mt-0.5">{errorMsg}</p>
                  </div>
                </div>
              )}

              {/* Candidate Standing Summary */}
              <div className="p-4 rounded-xl bg-surface-subtle border border-border-neutral space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="w-8 h-8 rounded-full bg-brand-leaf/20 text-brand-forest font-bold flex items-center justify-center text-xs">
                      {candidate.candidate_name.charAt(0)}
                    </span>
                    <div>
                      <h4 className="text-sm font-bold text-on-surface">
                        {candidate.candidate_name}
                      </h4>
                      <p className="text-[11px] text-muted-text font-mono">
                        {candidate.reference_id} &bull; {candidate.candidate_email}
                      </p>
                    </div>
                  </div>

                  {candidate.overall_score !== null && candidate.overall_score !== undefined && (
                    <div className="text-right">
                      <div className="inline-flex items-center gap-1 font-mono">
                        <Trophy className="w-3.5 h-3.5 text-amber-500" />
                        <span className="font-black text-sm text-brand-forest">
                          {candidate.overall_score}/100
                        </span>
                      </div>
                      <p className="text-[10px] text-muted-text uppercase font-bold tracking-wider">
                        Authoritative Score
                      </p>
                    </div>
                  )}
                </div>

                {/* Criteria Checklist */}
                <div className="grid grid-cols-3 gap-2 pt-2 border-t border-border-neutral text-[11px]">
                  <div className="flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    <span>
                      Availability:{' '}
                      <strong className="text-emerald-800">
                        {candidate.availability_status || 'AVAILABLE'}
                      </strong>
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    <span>
                      Interview:{' '}
                      <strong className="text-emerald-800">
                        {candidate.interview_status}
                      </strong>
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    <span>
                      Evaluation:{' '}
                      <strong className="text-emerald-800">
                        {candidate.evaluation_status || 'COMPLETED'}
                      </strong>
                    </span>
                  </div>
                </div>
              </div>

              {/* Target Project Summary */}
              {eligibility && (
                <div className="p-4 rounded-xl bg-emerald-50/40 border border-emerald-200/70 space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="text-[10px] font-extrabold uppercase tracking-wider text-emerald-800 bg-emerald-100/70 px-2 py-0.5 rounded">
                        Target Engagement
                      </span>
                      <h4 className="text-sm font-bold text-on-surface mt-1">
                        {eligibility.project_name}
                      </h4>
                    </div>

                    {/* Capacity Indicator */}
                    {capacity && (
                      <div className="text-right">
                        <div className="inline-flex items-center gap-1 text-xs font-bold text-slate-800">
                          <Users className="w-3.5 h-3.5 text-brand-forest" />
                          <span>
                            {capacity.allocated_count} / {capacity.trainers_required} Allocated
                          </span>
                        </div>
                        <p className="text-[10px] text-muted-text">
                          {capacity.available_slots} slot{capacity.available_slots === 1 ? '' : 's'}{' '}
                          remaining
                        </p>
                      </div>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-xs text-slate-700">
                    <div className="flex items-center gap-1.5">
                      <Building2 className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span className="truncate">{eligibility.institution}</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span>{eligibility.work_date}</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span>{eligibility.work_time}</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span className="truncate">
                        {eligibility.mode} &bull; {eligibility.location}
                      </span>
                    </div>
                  </div>
                </div>
              )}

              {/* Ineligibility Warning Checklist if not eligible */}
              {eligibility && !eligibility.eligible && (
                <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs space-y-1">
                  <div className="flex items-center gap-1.5 font-bold">
                    <AlertCircle className="w-4 h-4 text-amber-600" />
                    <span>Candidate Ineligibility Reasons:</span>
                  </div>
                  <ul className="list-disc list-inside space-y-0.5 text-[11px] pl-1">
                    {eligibility.reasons.map((r, i) => (
                      <li key={i}>{r}</li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Optional Admin Notes */}
              <div className="space-y-1.5">
                <label
                  htmlFor="admin-notes-textarea"
                  className="block text-xs font-bold text-on-surface"
                >
                  <span className="flex items-center gap-1">
                    <FileText className="w-3.5 h-3.5 text-slate-400" />
                    <span>Administrative Allocation Notes (Optional)</span>
                  </span>
                </label>
                <textarea
                  id="admin-notes-textarea"
                  rows={2}
                  value={adminNotes}
                  onChange={(e) => setAdminNotes(e.target.value)}
                  placeholder="e.g., Selected based on high technical score; confirmed availability for Lab 3 delivery."
                  className="w-full text-xs p-3 rounded-xl border border-border-neutral focus:border-brand-forest focus:ring-1 focus:ring-brand-forest outline-hidden resize-none"
                />
              </div>

              {/* Action Buttons */}
              <div className="pt-2 flex items-center justify-end gap-3 border-t border-border-neutral">
                <button
                  type="button"
                  onClick={onClose}
                  disabled={isSubmitting}
                  className="px-4 py-2 rounded-xl border border-border-neutral text-xs font-bold text-slate-700 hover:bg-surface-subtle transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleConfirmSelection}
                  disabled={isSubmitting || (eligibility !== null && !eligibility.eligible)}
                  className="px-5 py-2.5 rounded-xl bg-brand-forest text-white text-xs font-bold shadow-md hover:bg-brand-forest/90 disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-2 transition-all"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>Allocating Candidate...</span>
                    </>
                  ) : (
                    <>
                      <UserCheck className="w-3.5 h-3.5" />
                      <span>Confirm Selection</span>
                    </>
                  )}
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
