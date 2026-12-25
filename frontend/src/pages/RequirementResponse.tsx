import React, { useState, useEffect } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import {
  CheckCircle2,
  XCircle,
  AlertCircle,
  Clock,
  Calendar,
  Building2,
  MapPin,
  Check,
  ShieldCheck,
} from 'lucide-react';
import {
  verifyRequirementToken,
  submitRequirementResponse,
  type PublicRequirementVerifyResponse,
} from '../services/api';

export const RequirementResponse: React.FC = () => {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('t') || searchParams.get('token') || '';

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<PublicRequirementVerifyResponse | null>(null);

  // Form selections
  const [availability, setAvailability] = useState<'AVAILABLE' | 'NOT_AVAILABLE' | null>(null);
  const [chosenLocation, setChosenLocation] = useState<string>('');
  const [chosenCollege, setChosenCollege] = useState<string>('');
  const [submittedResult, setSubmittedResult] = useState<{
    success: boolean;
    availability: string;
    location?: string | null;
    college?: string | null;
    message: string;
  } | null>(null);

  useEffect(() => {
    if (!token) {
      setError('No response token provided in URL. Please check the link from your email.');
      setLoading(false);
      return;
    }

    const verify = async () => {
      try {
        setLoading(true);
        const res = await verifyRequirementToken(token);
        setData(res);
        if (res.already_responded) {
          setAvailability(res.current_status as any);
          if (res.chosen_location) setChosenLocation(res.chosen_location);
          if (res.chosen_college) setChosenCollege(res.chosen_college);
        }
      } catch (err: any) {
        setError(err.message || 'Failed to verify requirement opportunity link.');
      } finally {
        setLoading(false);
      }
    };

    verify();
  }, [token]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!availability) return;

    if (availability === 'AVAILABLE') {
      if (!chosenLocation) {
        alert('Please select a preferred location.');
        return;
      }
      if (!chosenCollege) {
        alert('Please select a preferred college.');
        return;
      }
    }

    try {
      setSubmitting(true);
      const res = await submitRequirementResponse({
        token,
        availability,
        location: availability === 'AVAILABLE' ? chosenLocation : undefined,
        college: availability === 'AVAILABLE' ? chosenCollege : undefined,
      });

      setSubmittedResult({
        success: true,
        availability: res.availability_status,
        location: res.chosen_location,
        college: res.chosen_college,
        message: res.message,
      });
    } catch (err: any) {
      alert(err.message || 'Failed to submit response.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-surface-subtle py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-2xl mx-auto space-y-6">
        {/* Institutional Branding */}
        <div className="text-center space-y-2">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider bg-brand-forest/10 text-brand-forest border border-brand-forest/20">
            <ShieldCheck className="w-3.5 h-3.5" />
            Verified Requirement Opportunity
          </span>
          <h1 className="text-2xl sm:text-3xl font-display font-extrabold text-on-surface">
            Aadhira Foundations
          </h1>
        </div>

        {/* Loading State */}
        {loading && (
          <div className="bg-white rounded-2xl border border-border-neutral p-12 text-center shadow-card space-y-4">
            <div className="w-10 h-10 border-3 border-brand-forest border-t-transparent rounded-full animate-spin mx-auto" />
            <p className="text-sm font-semibold text-muted-text">Verifying your invitation token...</p>
          </div>
        )}

        {/* Error State */}
        {!loading && error && (
          <div className="bg-white rounded-2xl border border-rose-200 p-8 text-center shadow-card space-y-4">
            <div className="w-12 h-12 bg-rose-50 text-rose-600 rounded-full flex items-center justify-center mx-auto">
              <AlertCircle className="w-6 h-6" />
            </div>
            <h2 className="text-lg font-bold text-on-surface">Invalid Link</h2>
            <p className="text-sm text-muted-text">{error}</p>
            <Link
              to="/"
              className="inline-flex items-center text-xs font-bold text-brand-forest hover:underline"
            >
              Return to Home
            </Link>
          </div>
        )}

        {/* Closed Post State */}
        {!loading && !error && data?.is_closed && (
          <div className="bg-white rounded-2xl border border-amber-200 p-8 text-center shadow-card space-y-4">
            <div className="w-12 h-12 bg-amber-50 text-amber-700 rounded-full flex items-center justify-center mx-auto">
              <Clock className="w-6 h-6" />
            </div>
            <h2 className="text-lg font-bold text-on-surface">Requirement Closed</h2>
            <p className="text-sm text-muted-text max-w-md mx-auto">
              This requirement posting for <strong>{data.role}</strong> has been closed by the administration and is no longer accepting new responses.
            </p>
          </div>
        )}

        {/* Already Responded State */}
        {!loading && !error && !data?.is_closed && data?.already_responded && !submittedResult && (
          <div className="bg-white rounded-2xl border border-border-neutral p-8 text-center shadow-card space-y-5">
            <div className="w-12 h-12 bg-emerald-50 text-emerald-600 rounded-full flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-on-surface">Response Already Recorded</h2>
              <p className="text-sm text-muted-text mt-1">
                Hello <strong>{data.candidate_name}</strong>, you have already submitted your response for this requirement.
              </p>
            </div>

            <div className="bg-surface-subtle border border-border-neutral rounded-xl p-4 max-w-sm mx-auto text-left text-xs space-y-2">
              <div className="flex justify-between">
                <span className="text-muted-text font-medium">Status:</span>
                <span className={`font-bold ${data.current_status === 'AVAILABLE' ? 'text-emerald-700' : 'text-rose-700'}`}>
                  {data.current_status}
                </span>
              </div>
              {data.chosen_location && (
                <div className="flex justify-between">
                  <span className="text-muted-text font-medium">Chosen Location:</span>
                  <span className="font-semibold text-on-surface">{data.chosen_location}</span>
                </div>
              )}
              {data.chosen_college && (
                <div className="flex justify-between">
                  <span className="text-muted-text font-medium">Chosen College:</span>
                  <span className="font-semibold text-on-surface">{data.chosen_college}</span>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Success Confirmation after Submission */}
        {submittedResult && (
          <div className="bg-white rounded-2xl border border-emerald-200 p-8 text-center shadow-card space-y-5">
            <div className="w-12 h-12 bg-emerald-50 text-emerald-600 rounded-full flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-on-surface">Response Submitted!</h2>
              <p className="text-sm text-muted-text mt-1">{submittedResult.message}</p>
            </div>

            <div className="bg-emerald-50/50 border border-emerald-200/60 rounded-xl p-4 max-w-sm mx-auto text-left text-xs space-y-2">
              <div className="flex justify-between">
                <span className="text-emerald-800 font-medium">Your Availability:</span>
                <span className="font-bold text-emerald-900">{submittedResult.availability}</span>
              </div>
              {submittedResult.location && (
                <div className="flex justify-between">
                  <span className="text-emerald-800 font-medium">Selected Location:</span>
                  <span className="font-semibold text-emerald-900">{submittedResult.location}</span>
                </div>
              )}
              {submittedResult.college && (
                <div className="flex justify-between">
                  <span className="text-emerald-800 font-medium">Selected College:</span>
                  <span className="font-semibold text-emerald-900">{submittedResult.college}</span>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Active Response Form */}
        {!loading && !error && !data?.is_closed && !data?.already_responded && !submittedResult && data && (
          <form onSubmit={handleSubmit} className="bg-white rounded-2xl border border-border-neutral p-6 sm:p-8 shadow-card space-y-6">
            {/* Opportunity Details Box */}
            <div className="bg-surface-subtle rounded-xl p-5 border border-border-neutral/70 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-muted-text uppercase tracking-wider">Opportunity</span>
                <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-brand-forest/10 text-brand-forest">
                  {data.trainers_required} Trainer(s) Needed
                </span>
              </div>
              <h3 className="text-lg font-bold text-on-surface">{data.role}</h3>

              <div className="space-y-1.5 pt-2 border-t border-border-neutral text-xs">
                <div className="flex items-start gap-2">
                  <Calendar className="w-4 h-4 text-brand-forest flex-shrink-0 mt-0.5" />
                  <div>
                    <span className="font-semibold text-on-surface">{data.no_of_days} Day(s) Engagement:</span>
                    <div className="flex flex-wrap gap-1.5 mt-1.5">
                      {data.dates.map((d) => (
                        <span key={d} className="px-2 py-0.5 rounded-md bg-white border border-border-neutral text-on-surface font-semibold">
                          {d}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Step 1: Availability Selection */}
            <div className="space-y-3">
              <label className="block text-xs font-bold uppercase tracking-wider text-muted-text">
                1. Are you available for this engagement? <span className="text-rose-600">*</span>
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setAvailability('AVAILABLE')}
                  className={`p-4 rounded-xl border text-left flex items-center justify-between transition-all ${
                    availability === 'AVAILABLE'
                      ? 'border-emerald-600 bg-emerald-50/60 ring-2 ring-emerald-600/20'
                      : 'border-border-neutral bg-white hover:bg-surface-subtle'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center ${availability === 'AVAILABLE' ? 'bg-emerald-600 text-white' : 'bg-surface-subtle text-muted-text'}`}>
                      <Check className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="text-sm font-bold text-on-surface">Yes, I am Available</div>
                      <div className="text-xs text-muted-text">I can take up this training</div>
                    </div>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setAvailability('NOT_AVAILABLE');
                    setChosenLocation('');
                    setChosenCollege('');
                  }}
                  className={`p-4 rounded-xl border text-left flex items-center justify-between transition-all ${
                    availability === 'NOT_AVAILABLE'
                      ? 'border-rose-600 bg-rose-50/60 ring-2 ring-rose-600/20'
                      : 'border-border-neutral bg-white hover:bg-surface-subtle'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center ${availability === 'NOT_AVAILABLE' ? 'bg-rose-600 text-white' : 'bg-surface-subtle text-muted-text'}`}>
                      <XCircle className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="text-sm font-bold text-on-surface">No, Not Available</div>
                      <div className="text-xs text-muted-text">Cannot attend these dates</div>
                    </div>
                  </div>
                </button>
              </div>
            </div>

            {/* Step 2 & 3: Location and College Selection (Only if Available) */}
            {availability === 'AVAILABLE' && (
              <div className="space-y-6 pt-4 border-t border-border-neutral animate-fade-in">
                {/* Location Selection */}
                <div className="space-y-3">
                  <label className="block text-xs font-bold uppercase tracking-wider text-muted-text flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-brand-forest" />
                    2. Choose Your Preferred Location <span className="text-rose-600">*</span>
                  </label>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                    {data.location_colleges.map((lc) => (
                      <button
                        key={lc.location}
                        type="button"
                        onClick={() => {
                          if (chosenLocation !== lc.location) {
                            setChosenLocation(lc.location);
                            setChosenCollege(''); // Clear previous location's college choice
                          }
                        }}
                        className={`px-4 py-3 rounded-xl border text-center text-xs font-bold transition-all ${
                          chosenLocation === lc.location
                            ? 'border-brand-forest bg-brand-forest text-white shadow-sm'
                            : 'border-border-neutral bg-white hover:bg-surface-subtle text-on-surface'
                        }`}
                      >
                        {lc.location}
                      </button>
                    ))}
                  </div>
                </div>

                {/* College Selection - ONLY rendered once a location is chosen, showing ONLY that location's colleges */}
                {chosenLocation && (
                  <div className="space-y-3">
                    <label className="block text-xs font-bold uppercase tracking-wider text-muted-text flex items-center gap-1.5">
                      <Building2 className="w-3.5 h-3.5 text-brand-forest" />
                      3. Choose College at {chosenLocation} <span className="text-rose-600">*</span>
                    </label>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                      {data.location_colleges
                        .find((lc) => lc.location === chosenLocation)
                        ?.colleges.map((col) => (
                          <button
                            key={col}
                            type="button"
                            onClick={() => setChosenCollege(col)}
                            className={`px-4 py-3 rounded-xl border text-center text-xs font-bold transition-all ${
                              chosenCollege === col
                                ? 'border-brand-forest bg-brand-forest text-white shadow-sm'
                                : 'border-border-neutral bg-white hover:bg-surface-subtle text-on-surface'
                            }`}
                          >
                            {col}
                          </button>
                        ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Submit Button */}
            <div className="pt-4">
              <button
                type="submit"
                disabled={submitting || !availability || (availability === 'AVAILABLE' && (!chosenLocation || !chosenCollege))}
                className="w-full py-3.5 px-6 rounded-xl bg-brand-forest hover:bg-brand-forest-dark text-white font-bold text-sm shadow-sm transition-all disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {submitting ? 'Submitting...' : 'Confirm & Submit Response'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
