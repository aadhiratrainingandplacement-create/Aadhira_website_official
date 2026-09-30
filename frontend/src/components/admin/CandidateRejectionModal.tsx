import React, { useState } from 'react';
import { X, UserX, CheckCircle2, AlertTriangle, Loader2 } from 'lucide-react';
import { adminApi, type CandidateRankingItem } from '../../services/adminApi';

interface CandidateRejectionModalProps {
  candidate: CandidateRankingItem;
  onClose: () => void;
  onSuccess: () => void;
}

export const CandidateRejectionModal: React.FC<CandidateRejectionModalProps> = ({
  candidate,
  onClose,
  onSuccess,
}) => {
  const [reason, setReason] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isDone, setIsDone] = useState<boolean>(false);
  const [resultMsg, setResultMsg] = useState<string>('');

  const projectId = candidate.project_id;

  const handleConfirmRejection = async () => {
    if (!projectId) {
      setErrorMsg('Candidate is not associated with a specific project.');
      return;
    }

    setIsSubmitting(true);
    setErrorMsg(null);

    try {
      const res = await adminApi.rejectCandidate(
        projectId,
        candidate.application_id,
        reason.trim() || undefined
      );
      setIsDone(true);
      setResultMsg(res.message);
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to reject candidate.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-fade-in">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg border border-border-neutral overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-border-neutral bg-surface-subtle">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-rose-50 border border-rose-200 flex items-center justify-center text-rose-600">
              <UserX className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-display font-bold text-sm text-on-surface">Reject Candidate</h3>
              <p className="text-[11px] text-muted-text">{candidate.project_name || 'Project Assessment'}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            disabled={isSubmitting}
            className="p-1 rounded-lg hover:bg-slate-200/60 text-muted-text transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-4">
          {isDone ? (
            <div className="text-center py-4 space-y-3">
              <div className="w-12 h-12 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-600 flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <h4 className="font-bold text-base text-on-surface">Candidate Rejected &amp; Notified</h4>
              <p className="text-xs text-muted-text leading-relaxed max-w-sm mx-auto">
                {resultMsg || `Candidate '${candidate.candidate_name}' has been updated to REJECTED and notified via email.`}
              </p>
              <div className="pt-2">
                <button
                  onClick={onSuccess}
                  className="px-4 py-2 rounded-lg bg-brand-forest text-white text-xs font-bold hover:bg-brand-forest/90 transition-all cursor-pointer"
                >
                  Done
                </button>
              </div>
            </div>
          ) : (
            <>
              {/* Candidate Info Box */}
              <div className="bg-surface-subtle border border-border-neutral rounded-xl p-4 text-xs space-y-2">
                <div className="flex justify-between items-center">
                  <span className="text-muted-text font-medium">Candidate:</span>
                  <span className="font-bold text-on-surface">{candidate.candidate_name} ({candidate.candidate_email})</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-muted-text font-medium">Domain:</span>
                  <span className="font-semibold text-brand-forest">{candidate.domain}</span>
                </div>
                {candidate.overall_score !== null && (
                  <div className="flex justify-between items-center">
                    <span className="text-muted-text font-medium">Interview Score:</span>
                    <span className="font-mono font-bold text-on-surface">{candidate.overall_score}/100</span>
                  </div>
                )}
              </div>

              {/* Warning Notice */}
              <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl flex items-start gap-2.5 text-xs text-amber-800">
                <AlertTriangle className="w-4 h-4 flex-shrink-0 text-amber-600 mt-0.5" />
                <p className="leading-relaxed">
                  Rejecting this candidate sets their allocation status to <strong>REJECTED</strong> for this project and dispatches a polite notification email encouraging future opportunities.
                </p>
              </div>

              {/* Optional Reason Area */}
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-on-surface">
                  Administrative Reason / Feedback <span className="text-muted-text font-normal">(Optional)</span>
                </label>
                <textarea
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="e.g. Below required scoring threshold for advanced curriculum delivery..."
                  rows={3}
                  className="w-full text-xs p-2.5 border border-border-neutral rounded-lg focus:outline-none focus:ring-1 focus:ring-brand-forest bg-white"
                />
              </div>

              {errorMsg && (
                <div className="p-2.5 bg-rose-50 text-rose-800 text-xs rounded-lg border border-rose-200 font-semibold">
                  {errorMsg}
                </div>
              )}

              {/* Actions */}
              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  disabled={isSubmitting}
                  className="px-3.5 py-2 rounded-lg text-xs font-semibold text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleConfirmRejection}
                  disabled={isSubmitting}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-bold bg-rose-600 text-white hover:bg-rose-700 transition-all shadow-xs disabled:opacity-50 cursor-pointer"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>Rejecting...</span>
                    </>
                  ) : (
                    <>
                      <UserX className="w-3.5 h-3.5" />
                      <span>Confirm Rejection</span>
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
