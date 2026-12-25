import React, { useState, useEffect, useCallback } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import {
  CheckCircle2,
  XCircle,
  AlertCircle,
  Calendar,
  Clock,
  Building,
  MapPin,
  Briefcase,
  Layers,
  Loader2,
  ShieldCheck,
} from 'lucide-react';
import logoImg from '../assets/logo.png';
import { Button } from '../components/Button';
import {
  verifyAvailabilityToken,
  submitAvailabilityResponse,
  type PublicAvailabilityVerifyResponse,
  type PublicAvailabilitySubmitResponse,
} from '../services/api';

export const AvailabilityResponse: React.FC = () => {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('t') || searchParams.get('token') || '';
  const initialAction = (searchParams.get('a') || searchParams.get('action') || '').toUpperCase();

  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [verifyData, setVerifyData] = useState<PublicAvailabilityVerifyResponse | null>(null);
  const [submitResult, setSubmitResult] = useState<PublicAvailabilitySubmitResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notes, setNotes] = useState<string>('');

  const executeSubmission = useCallback(async (action: 'YES' | 'NO') => {
    if (!token) return;
    setIsSubmitting(true);
    setError(null);
    try {
      const res = await submitAvailabilityResponse(token, action, notes.trim() || undefined);
      setSubmitResult(res);
    } catch (err: unknown) {
      if (err instanceof Error) {
        setError(err.message);
      } else {
        setError('Failed to record availability response.');
      }
    } finally {
      setIsSubmitting(false);
    }
  }, [token, notes]);

  useEffect(() => {
    if (!token) {
      setIsLoading(false);
      setError('No verification token was provided in the request link.');
      return;
    }

    let isMounted = true;
    setIsLoading(true);
    setError(null);

    verifyAvailabilityToken(token)
      .then((data) => {
        if (!isMounted) return;
        setVerifyData(data);

        // If action was passed directly in URL query param (e.g., YES/NO click in email)
        // and link is valid and not yet responded
        if (
          !data.is_expired &&
          !data.already_responded &&
          (initialAction === 'YES' || initialAction === 'NO')
        ) {
          executeSubmission(initialAction as 'YES' | 'NO');
        }
      })
      .catch((err) => {
        if (!isMounted) return;
        setError(err.message || 'Invalid or expired invitation token.');
      })
      .finally(() => {
        if (isMounted) setIsLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [token, initialAction, executeSubmission]);

  return (
    <div className="min-h-[85vh] bg-surface-subtle py-12 px-4 sm:px-6 lg:px-8 flex flex-col justify-center items-center">
      {/* Brand Header */}
      <div className="mb-8 text-center flex flex-col items-center">
        <Link to="/" className="inline-flex items-center gap-3 group mb-2 focus:outline-none">
          <img
            src={logoImg}
            alt="Aadhira Logo"
            className="h-12 w-12 rounded-full object-contain bg-white p-0.5 shadow-sm border border-brand-teal/20"
          />
          <div className="text-left">
            <span className="font-display font-extrabold text-xl leading-tight tracking-wide text-brand-dark group-hover:text-brand-forest transition-colors block">
              AADHIRA
            </span>
            <span className="text-[11px] font-bold tracking-widest text-brand-forest uppercase block">
              Placements &amp; Training
            </span>
          </div>
        </Link>
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-surface-leaf border border-brand-leaf/40 text-[11px] font-bold text-brand-forest uppercase tracking-wider mt-2">
          <ShieldCheck className="w-3.5 h-3.5" />
          <span>Secure Trainer Work Verification</span>
        </div>
      </div>

      <div className="w-full max-w-xl bg-white border border-border-neutral rounded-2xl shadow-elevated overflow-hidden">
        {/* Loading State */}
        {isLoading && (
          <div className="p-12 text-center space-y-4">
            <Loader2 className="w-10 h-10 animate-spin text-brand-forest mx-auto" />
            <p className="text-sm font-semibold text-on-surface">
              Verifying availability link security credentials...
            </p>
          </div>
        )}

        {/* Error / Invalid Token State */}
        {!isLoading && error && (
          <div className="p-8 text-center space-y-4">
            <div className="w-14 h-14 rounded-full bg-rose-50 border border-rose-200 text-rose-600 flex items-center justify-center mx-auto shadow-sm">
              <AlertCircle className="w-8 h-8" />
            </div>
            <div>
              <h3 className="text-lg font-display font-bold text-on-surface">
                Verification Issue
              </h3>
              <p className="text-sm text-rose-700 mt-1 max-w-sm mx-auto leading-relaxed">
                {error}
              </p>
            </div>
            <div className="pt-4 border-t border-border-neutral">
              <Link to="/">
                <Button variant="outline" size="sm">
                  Return to Home
                </Button>
              </Link>
            </div>
          </div>
        )}

        {/* Success / Result State: Candidate Confirmed YES */}
        {!isLoading && !error && submitResult && submitResult.availability_status === 'AVAILABLE' && (
          <div className="p-8 text-center space-y-6 animate-fade-in">
            <div className="w-16 h-16 rounded-full bg-emerald-50 border-2 border-emerald-500 text-emerald-600 flex items-center justify-center mx-auto shadow-md">
              <CheckCircle2 className="w-10 h-10" />
            </div>

            <div className="space-y-2">
              <span className="text-xs font-bold uppercase tracking-widest text-brand-forest block">
                Aadhira Placements &amp; Training
              </span>
              <h2 className="text-2xl font-display font-extrabold text-brand-dark">
                Availability Confirmed
              </h2>
              <p className="text-sm font-semibold text-on-surface">
                Thank you, <span className="text-brand-forest font-bold">{submitResult.candidate_name}</span>.
              </p>
            </div>

            <div className="bg-surface-leaf/40 border border-brand-leaf/30 rounded-xl p-5 text-left text-xs space-y-2.5">
              <p className="text-muted-text font-medium">
                You have confirmed that you are available for:
              </p>
              <div className="space-y-1.5 pt-1">
                <div className="flex items-start gap-2">
                  <Briefcase className="w-4 h-4 text-brand-forest flex-shrink-0 mt-0.5" />
                  <span className="font-bold text-on-surface">
                    Project: <span className="font-semibold text-on-surface-variant">{submitResult.project_name}</span>
                  </span>
                </div>
                <div className="flex items-start gap-2">
                  <Calendar className="w-4 h-4 text-brand-forest flex-shrink-0 mt-0.5" />
                  <span className="font-bold text-on-surface">
                    Date: <span className="font-semibold text-on-surface-variant">{submitResult.work_date}</span>
                  </span>
                </div>
                <div className="flex items-start gap-2">
                  <Clock className="w-4 h-4 text-brand-forest flex-shrink-0 mt-0.5" />
                  <span className="font-bold text-on-surface">
                    Time: <span className="font-semibold text-on-surface-variant">{submitResult.work_time}</span>
                  </span>
                </div>
              </div>
            </div>

            <div className="p-4 bg-emerald-50/70 border border-emerald-200/80 rounded-xl text-xs text-emerald-900 font-semibold">
              Your response has been recorded. Our training coordination team will contact you with session logistics.
            </div>

            <div className="pt-2">
              <Link to="/">
                <Button variant="primary" size="md">
                  Back to Aadhira Portal
                </Button>
              </Link>
            </div>
          </div>
        )}

        {/* Success / Result State: Candidate Indicated NO */}
        {!isLoading && !error && submitResult && submitResult.availability_status === 'NOT_AVAILABLE' && (
          <div className="p-8 text-center space-y-6 animate-fade-in">
            <div className="w-16 h-16 rounded-full bg-rose-50 border-2 border-rose-400 text-rose-600 flex items-center justify-center mx-auto shadow-md">
              <XCircle className="w-10 h-10" />
            </div>

            <div className="space-y-2">
              <span className="text-xs font-bold uppercase tracking-widest text-muted-text block">
                Aadhira Placements &amp; Training
              </span>
              <h2 className="text-2xl font-display font-extrabold text-on-surface">
                Availability Response
              </h2>
              <p className="text-sm font-semibold text-on-surface">
                Thank you, <span className="text-brand-forest font-bold">{submitResult.candidate_name}</span>.
              </p>
            </div>

            <div className="bg-surface-subtle border border-border-neutral rounded-xl p-5 text-left text-xs space-y-2.5">
              <p className="text-muted-text font-medium">
                You have indicated that you are not available for:
              </p>
              <div className="space-y-1.5 pt-1">
                <div className="flex items-start gap-2">
                  <Briefcase className="w-4 h-4 text-muted-text flex-shrink-0 mt-0.5" />
                  <span className="font-bold text-on-surface">
                    Project: <span className="font-semibold text-on-surface-variant">{submitResult.project_name}</span>
                  </span>
                </div>
                <div className="flex items-start gap-2">
                  <Calendar className="w-4 h-4 text-muted-text flex-shrink-0 mt-0.5" />
                  <span className="font-bold text-on-surface">
                    Date: <span className="font-semibold text-on-surface-variant">{submitResult.work_date}</span>
                  </span>
                </div>
                <div className="flex items-start gap-2">
                  <Clock className="w-4 h-4 text-muted-text flex-shrink-0 mt-0.5" />
                  <span className="font-bold text-on-surface">
                    Time: <span className="font-semibold text-on-surface-variant">{submitResult.work_time}</span>
                  </span>
                </div>
              </div>
            </div>

            <div className="p-4 bg-surface-subtle border border-border-neutral rounded-xl text-xs text-muted-text font-medium">
              Your response has been recorded. We will reach out for upcoming project schedules matching your technical domain.
            </div>

            <div className="pt-2">
              <Link to="/">
                <Button variant="outline" size="md">
                  Back to Aadhira Portal
                </Button>
              </Link>
            </div>
          </div>
        )}

        {/* Interactive Choice Form State (When not already submitted) */}
        {!isLoading && !error && !submitResult && verifyData && (
          <div className="p-8 space-y-6">
            {/* Header info */}
            <div className="text-center space-y-1">
              <h2 className="text-xl font-display font-extrabold text-on-surface">
                Trainer Opportunity Confirmation
              </h2>
              <p className="text-xs text-muted-text">
                Hello <span className="font-bold text-brand-forest">{verifyData.candidate_name}</span>, please confirm your work availability for the engagement below.
              </p>
            </div>

            {/* Project Details Box */}
            <div className="bg-surface-leaf/30 border border-brand-leaf/30 rounded-xl p-5 text-xs space-y-3">
              <div className="border-b border-border-subtle pb-3">
                <span className="text-[10px] font-bold uppercase tracking-wider text-brand-forest block">
                  Project Engagement
                </span>
                <span className="text-sm font-bold text-on-surface block mt-0.5">
                  {verifyData.project_name}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                <div className="flex items-start gap-2">
                  <Building className="w-3.5 h-3.5 text-brand-forest mt-0.5 flex-shrink-0" />
                  <div>
                    <span className="text-[10px] text-muted-text uppercase font-bold block">
                      Institution
                    </span>
                    <span className="font-semibold text-on-surface">{verifyData.institution}</span>
                  </div>
                </div>

                {verifyData.role && (
                  <div className="flex items-start gap-2">
                    <Briefcase className="w-3.5 h-3.5 text-brand-forest mt-0.5 flex-shrink-0" />
                    <div>
                      <span className="text-[10px] text-muted-text uppercase font-bold block">
                        Role &bull; Category
                      </span>
                      <span className="font-semibold text-on-surface">
                        {verifyData.role} {verifyData.category ? `(${verifyData.category})` : ''}
                      </span>
                    </div>
                  </div>
                )}

                <div className="flex items-start gap-2">
                  <Briefcase className="w-3.5 h-3.5 text-brand-forest mt-0.5 flex-shrink-0" />
                  <div>
                    <span className="text-[10px] text-muted-text uppercase font-bold block">
                      Domain
                    </span>
                    <span className="font-semibold text-on-surface">{verifyData.domain}</span>
                  </div>
                </div>

                <div className="flex items-start gap-2">
                  <Calendar className="w-3.5 h-3.5 text-brand-forest mt-0.5 flex-shrink-0" />
                  <div>
                    <span className="text-[10px] text-muted-text uppercase font-bold block">
                      Work Schedule
                    </span>
                    <span className="font-semibold text-on-surface">
                      {verifyData.work_date}
                      {verifyData.to_date && verifyData.to_date.trim() ? ` to ${verifyData.to_date}` : ''}
                      {verifyData.duration_days ? ` (${verifyData.duration_days} Day${verifyData.duration_days > 1 ? 's' : ''})` : ''}
                    </span>
                  </div>
                </div>

                <div className="flex items-start gap-2">
                  <Clock className="w-3.5 h-3.5 text-brand-forest mt-0.5 flex-shrink-0" />
                  <div>
                    <span className="text-[10px] text-muted-text uppercase font-bold block">
                      Work Time
                    </span>
                    <span className="font-semibold text-on-surface">{verifyData.work_time}</span>
                  </div>
                </div>

                <div className="flex items-start gap-2">
                  <Layers className="w-3.5 h-3.5 text-brand-forest mt-0.5 flex-shrink-0" />
                  <div>
                    <span className="text-[10px] text-muted-text uppercase font-bold block">
                      Mode
                    </span>
                    <span className="font-semibold text-on-surface">{verifyData.mode}</span>
                  </div>
                </div>

                {(verifyData.venue || verifyData.location) && (
                  <div className="flex items-start gap-2">
                    <MapPin className="w-3.5 h-3.5 text-brand-forest mt-0.5 flex-shrink-0" />
                    <div>
                      <span className="text-[10px] text-muted-text uppercase font-bold block">
                        Venue &bull; Location
                      </span>
                      <span className="font-semibold text-on-surface">
                        {verifyData.venue ? `${verifyData.venue}, ` : ''}{verifyData.location || ''}
                      </span>
                    </div>
                  </div>
                )}
              </div>

              {verifyData.requirements && (
                <div className="pt-2 border-t border-border-subtle">
                  <span className="text-[10px] text-muted-text uppercase font-bold block">
                    Requirements Focus
                  </span>
                  <span className="text-on-surface-variant italic mt-0.5 block">
                    {verifyData.requirements}
                  </span>
                </div>
              )}
            </div>

            {/* If already responded or expired */}
            {verifyData.is_expired ? (
              <div className="p-4 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-800 font-semibold text-center">
                This availability invitation link has expired. Please contact Aadhira coordinators if you still wish to participate.
              </div>
            ) : verifyData.already_responded ? (
              <div className="p-4 bg-surface-leaf border border-brand-leaf/40 rounded-xl text-xs text-brand-dark font-semibold text-center">
                You have already recorded your availability response as: <span className="font-bold text-brand-forest uppercase">{verifyData.current_status}</span>.
              </div>
            ) : (
              /* Action response buttons */
              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-muted-text mb-1.5">
                    Optional Comments / Notes
                  </label>
                  <input
                    type="text"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="e.g. Confirming offline presence in Coimbatore on given date..."
                    className="w-full px-3.5 py-2.5 text-xs rounded-lg border border-border-neutral bg-surface-subtle text-on-surface focus:outline-none focus:bg-white focus:border-brand-forest focus:ring-1 focus:ring-brand-forest"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                  <button
                    type="button"
                    disabled={isSubmitting}
                    onClick={() => executeSubmission('YES')}
                    className="w-full py-3 px-4 rounded-xl font-display font-bold text-sm bg-emerald-600 hover:bg-emerald-700 active:scale-[0.98] text-white shadow-md transition-all flex items-center justify-center space-x-2 disabled:opacity-50"
                  >
                    {isSubmitting ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <>
                        <CheckCircle2 className="w-4 h-4" />
                        <span>YES, I AM AVAILABLE</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    disabled={isSubmitting}
                    onClick={() => executeSubmission('NO')}
                    className="w-full py-3 px-4 rounded-xl font-display font-bold text-sm bg-rose-600 hover:bg-rose-700 active:scale-[0.98] text-white shadow-md transition-all flex items-center justify-center space-x-2 disabled:opacity-50"
                  >
                    {isSubmitting ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <>
                        <XCircle className="w-4 h-4" />
                        <span>NO, I AM NOT AVAILABLE</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
export default AvailabilityResponse;
