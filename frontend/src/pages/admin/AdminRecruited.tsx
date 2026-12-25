import React, { useState, useEffect, useCallback } from 'react';
import {
  Search,
  CheckCircle2,
  Clock,
  XCircle,
  AlertTriangle,
  RefreshCw,
  Mail,
  Phone,
  Briefcase,
  MapPin,
  Calendar,
  Megaphone,
  Building,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
} from 'lucide-react';
import { Button } from '../../components/Button';
import {
  adminApi,
  extractErrorMessage,
  type CandidateInvitationResponse,
} from '../../services/adminApi';

type TabStatus = 'ALL' | 'AVAILABLE' | 'PENDING' | 'NOT_AVAILABLE' | 'NO_RESPONSE';

export const AdminRecruited: React.FC = () => {
  const [invitations, setInvitations] = useState<CandidateInvitationResponse[]>([]);
  const [totalInvitations, setTotalInvitations] = useState<number>(0);
  const [totalPages, setTotalPages] = useState<number>(1);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [pageSize] = useState<number>(10);

  // Tabs & Search
  const [activeTab, setActiveTab] = useState<TabStatus>('AVAILABLE');
  const [search, setSearch] = useState<string>('');

  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  // Resend action state
  const [resendingId, setResendingId] = useState<number | null>(null);
  const [actionNotice, setActionNotice] = useState<string | null>(null);

  const fetchInvitations = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await adminApi.getInvitations({
        page: currentPage,
        pageSize,
        availabilityStatus: activeTab !== 'ALL' ? activeTab : undefined,
        search: search.trim() || undefined,
      });
      setInvitations(res.items);
      setTotalInvitations(res.total);
      setTotalPages(res.total_pages);
    } catch (err: unknown) {
      setError(extractErrorMessage(err, 'Failed to fetch recruited candidates.'));
    } finally {
      setIsLoading(false);
    }
  }, [currentPage, pageSize, activeTab, search]);

  useEffect(() => {
    fetchInvitations();
  }, [fetchInvitations]);

  const handleTabChange = (tab: TabStatus) => {
    setActiveTab(tab);
    setCurrentPage(1);
  };

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearch(e.target.value);
    setCurrentPage(1);
  };

  const handleResend = async (invitationId: number, candidateName: string) => {
    setResendingId(invitationId);
    setActionNotice(null);
    try {
      const res = await adminApi.resendInvitation(invitationId);
      setActionNotice(
        `Invitation re-sent successfully to ${candidateName}. ${res.email_delivery_message || ''}`
      );
      setTimeout(() => setActionNotice(null), 6000);
      fetchInvitations();
    } catch (err: unknown) {
      setError(extractErrorMessage(err, 'Failed to resend invitation.'));
    } finally {
      setResendingId(null);
    }
  };

  const formatDate = (isoString?: string | null) => {
    if (!isoString) return '—';
    try {
      const d = new Date(isoString);
      return d.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return isoString;
    }
  };

  const tabs: { key: TabStatus; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { key: 'AVAILABLE', label: 'Confirmed Available', icon: CheckCircle2 },
    { key: 'ALL', label: 'All Dispatches', icon: Briefcase },
    { key: 'PENDING', label: 'Pending Response', icon: Clock },
    { key: 'NOT_AVAILABLE', label: 'Declined (Unavailable)', icon: XCircle },
    { key: 'NO_RESPONSE', label: 'No Response / Expired', icon: AlertTriangle },
  ];

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="bg-white border border-border-neutral p-6 sm:p-8 rounded-2xl shadow-subtle flex flex-col sm:flex-row sm:items-center justify-between gap-6 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 bg-emerald-50 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 mb-3">
            <span className="w-2 h-2 rounded-full bg-emerald-500" />
            <span className="text-[11px] font-bold tracking-widest text-emerald-800 uppercase">
              RECRUITED &amp; CONFIRMED TALENT
            </span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-display font-extrabold text-on-surface tracking-tight">
            Recruited Candidates &amp; Availability
          </h2>
          <p className="text-sm text-muted-text mt-1.5 max-w-2xl leading-relaxed">
            Candidates who have verified their availability for upcoming institutional training schedules. Track confirmations, review schedules, and manage active engagements.
          </p>
        </div>

        <div className="flex items-center gap-3 relative z-10 flex-shrink-0">
          <button
            onClick={() => fetchInvitations()}
            disabled={isLoading}
            className="inline-flex items-center space-x-1.5 px-4 py-2.5 text-xs font-semibold rounded-lg border border-border-neutral bg-white hover:bg-surface-subtle text-on-surface shadow-subtle transition-all disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 text-brand-forest ${isLoading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
          <Button to="/admin/requirement-posts" variant="primary" size="md" rightIcon={<Megaphone className="w-4 h-4" />}>
            New Requirement Post
          </Button>
        </div>
      </div>

      {/* Action Notice Toast */}
      {actionNotice && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl text-sm flex items-center gap-3 shadow-subtle animate-fade-in">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 flex-shrink-0" />
          <span className="font-semibold">{actionNotice}</span>
        </div>
      )}

      {/* Error Alert */}
      {error && (
        <div className="p-4 bg-rose-50 border border-rose-200 text-rose-800 rounded-xl text-sm shadow-subtle">
          {error}
        </div>
      )}

      {/* Filter Tabs and Search Toolbar */}
      <div className="bg-white border border-border-neutral rounded-2xl p-5 shadow-subtle space-y-4">
        {/* Status Tabs */}
        <div className="flex flex-wrap gap-2 border-b border-border-subtle pb-4">
          {tabs.map((t) => {
            const Icon = t.icon;
            const isActive = activeTab === t.key;
            return (
              <button
                key={t.key}
                onClick={() => handleTabChange(t.key)}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                  isActive
                    ? t.key === 'AVAILABLE'
                      ? 'bg-emerald-600 text-white shadow-sm'
                      : 'bg-brand-forest text-white shadow-sm'
                    : 'bg-surface-subtle text-muted-text hover:text-on-surface hover:bg-surface-subtle/80'
                }`}
              >
                <Icon className={`w-3.5 h-3.5 ${isActive ? 'text-white' : ''}`} />
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>

        {/* Search input & Result count */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-muted-text absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={handleSearchChange}
              placeholder="Search candidate name, project, institution, domain..."
              className="w-full pl-10 pr-4 py-2 text-sm rounded-xl border border-border-neutral bg-surface-subtle/50 text-on-surface focus:outline-none focus:bg-white focus:border-brand-forest focus:ring-1 focus:ring-brand-forest font-medium transition-all"
            />
          </div>

          <span className="text-xs font-semibold text-muted-text bg-surface-subtle px-3 py-2 rounded-xl border border-border-neutral self-start sm:self-auto">
            Showing <strong className="text-on-surface font-display">{totalInvitations}</strong> candidates
          </span>
        </div>
      </div>

      {/* Candidate Invitations List */}
      {isLoading ? (
        <div className="bg-white border border-border-neutral rounded-2xl p-16 text-center shadow-subtle space-y-3">
          <RefreshCw className="w-8 h-8 text-brand-forest animate-spin mx-auto" />
          <p className="text-sm font-semibold text-muted-text">Loading candidate records...</p>
        </div>
      ) : invitations.length === 0 ? (
        <div className="bg-white border border-border-neutral rounded-2xl p-16 text-center shadow-subtle space-y-3">
          <CheckCircle2 className="w-10 h-10 text-muted-text/50 mx-auto" />
          <h3 className="font-display font-bold text-lg text-on-surface">No Records Found</h3>
          <p className="text-xs text-muted-text max-w-sm mx-auto">
            No candidates matched the current tab or search criteria.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {invitations.map((inv) => {
            const isConfirmedAvailable = inv.availability_status === 'AVAILABLE';
            const datesDisplay = inv.to_date && inv.to_date.trim()
              ? `${inv.work_date} to ${inv.to_date}`
              : inv.work_date;
            const durationDisplay = inv.duration_days ? `${inv.duration_days} Day(s)` : '1 Day';

            return (
              <div
                key={inv.id}
                className={`bg-white rounded-2xl border p-5 sm:p-6 shadow-subtle transition-all ${
                  isConfirmedAvailable
                    ? 'border-emerald-300 hover:border-emerald-500 bg-emerald-50/10'
                    : 'border-border-neutral hover:border-brand-forest/30'
                }`}
              >
                <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-6">
                  {/* Left Column: Candidate & Status */}
                  <div className="space-y-3 lg:w-1/3">
                    <div className="flex items-center gap-2.5">
                      <span
                        className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-extrabold uppercase tracking-wider border ${
                          inv.availability_status === 'AVAILABLE'
                            ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
                            : inv.availability_status === 'NOT_AVAILABLE'
                            ? 'bg-rose-100 text-rose-800 border-rose-300'
                            : 'bg-amber-100 text-amber-800 border-amber-300'
                        }`}
                      >
                        {inv.availability_status === 'AVAILABLE' && <CheckCircle2 className="w-3.5 h-3.5" />}
                        {inv.availability_status === 'NOT_AVAILABLE' && <XCircle className="w-3.5 h-3.5" />}
                        {inv.availability_status === 'PENDING' && <Clock className="w-3.5 h-3.5" />}
                        {inv.availability_status === 'NO_RESPONSE' && <AlertTriangle className="w-3.5 h-3.5" />}
                        {inv.availability_status.replace(/_/g, ' ')}
                      </span>

                      <span className="text-[11px] font-mono font-semibold text-muted-text">
                        Invite #{inv.id}
                      </span>
                    </div>

                    <div>
                      <h4 className="font-display font-extrabold text-lg text-on-surface">
                        {inv.candidate_name}
                      </h4>
                      {inv.candidate_city && (
                        <p className="text-xs text-muted-text flex items-center gap-1 mt-0.5">
                          <MapPin className="w-3 h-3 text-muted-text" /> {inv.candidate_city}
                        </p>
                      )}
                    </div>

                    <div className="space-y-1 text-xs text-muted-text pt-2 border-t border-border-subtle">
                      <div className="flex items-center gap-2">
                        <Mail className="w-3.5 h-3.5 text-muted-text flex-shrink-0" />
                        <span className="truncate">{inv.candidate_email}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Phone className="w-3.5 h-3.5 text-muted-text flex-shrink-0" />
                        <span>{inv.candidate_phone}</span>
                      </div>
                    </div>

                    {inv.availability_notes && (
                      <div className="p-3 bg-amber-50 border border-amber-200/80 rounded-xl text-xs text-amber-900">
                        <span className="font-bold block mb-0.5">Candidate Note:</span>
                        {inv.availability_notes}
                      </div>
                    )}
                  </div>

                  {/* Middle Column: Opportunity Details */}
                  <div className="space-y-3 lg:w-5/12 bg-surface-subtle/50 p-4 rounded-xl border border-border-neutral/70">
                    <div className="flex items-center justify-between pb-2 border-b border-border-subtle">
                      <span className="text-[11px] uppercase font-bold text-muted-text tracking-wider flex items-center gap-1.5">
                        <Building className="w-3.5 h-3.5 text-brand-forest" />
                        Engagement Details
                      </span>
                      <span className="text-xs font-bold text-brand-forest bg-surface-leaf px-2.5 py-0.5 rounded-md border border-brand-leaf/30">
                        {inv.mode}
                      </span>
                    </div>

                    <div>
                      <h5 className="font-display font-bold text-sm text-on-surface">
                        {inv.project_name}
                      </h5>
                      <p className="text-xs text-brand-dark font-medium mt-0.5">
                        {inv.institution}
                      </p>
                    </div>

                    <div className="grid grid-cols-2 gap-2.5 text-xs text-muted-text pt-2 border-t border-border-subtle">
                      <div>
                        <span className="text-[10px] uppercase font-bold text-muted-text block">Role &amp; Domain</span>
                        <span className="font-semibold text-on-surface">
                          {inv.role || 'Trainer'} &bull; {inv.domain}
                        </span>
                      </div>

                      <div>
                        <span className="text-[10px] uppercase font-bold text-muted-text block">Schedule</span>
                        <span className="font-semibold text-on-surface flex items-center gap-1">
                          <Calendar className="w-3 h-3 text-brand-forest" /> {datesDisplay}
                        </span>
                      </div>

                      <div>
                        <span className="text-[10px] uppercase font-bold text-muted-text block">Duration &amp; Time</span>
                        <span className="font-medium text-on-surface">
                          {durationDisplay} ({inv.work_time})
                        </span>
                      </div>

                      <div>
                        <span className="text-[10px] uppercase font-bold text-muted-text block">Location / Venue</span>
                        <span className="font-medium text-on-surface truncate block" title={inv.venue || inv.location}>
                          {inv.venue ? `${inv.venue} (${inv.location})` : inv.location}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Right Column: Timestamps & Action */}
                  <div className="space-y-3 lg:w-1/4 flex flex-col justify-between">
                    <div className="space-y-1.5 text-xs text-muted-text">
                      <div className="flex justify-between">
                        <span>Invited:</span>
                        <span className="font-medium text-on-surface">{formatDate(inv.invitation_sent_at)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Responded:</span>
                        <span className="font-medium text-on-surface">
                          {formatDate(inv.availability_responded_at)}
                        </span>
                      </div>
                      {inv.token_expires_at && (
                        <div className="flex justify-between">
                          <span>Token Expiry:</span>
                          <span className="font-medium text-on-surface">{formatDate(inv.token_expires_at)}</span>
                        </div>
                      )}
                    </div>

                    <div className="pt-3 border-t border-border-subtle flex flex-col gap-2">
                      {inv.availability_status === 'PENDING' && (
                        <Button
                          onClick={() => handleResend(inv.id, inv.candidate_name)}
                          variant="outline"
                          size="sm"
                          isLoading={resendingId === inv.id}
                          className="w-full justify-center text-xs font-bold"
                          leftIcon={<RefreshCw className="w-3.5 h-3.5" />}
                        >
                          Resend Invitation
                        </Button>
                      )}

                      {inv.availability_yes_url && (
                        <a
                          href={inv.availability_yes_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg border border-border-neutral text-xs font-semibold text-muted-text hover:text-brand-forest hover:bg-surface-subtle transition-all"
                        >
                          <span>Test Candidate Link</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Pagination Bar */}
      {totalPages > 1 && (
        <div className="bg-white border border-border-neutral rounded-2xl p-4 shadow-subtle flex items-center justify-between">
          <span className="text-xs text-muted-text font-semibold">
            Showing Page <strong className="text-on-surface">{currentPage}</strong> of{' '}
            <strong className="text-on-surface">{totalPages}</strong>
          </span>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              disabled={currentPage <= 1 || isLoading}
              className="p-2 rounded-lg border border-border-neutral text-on-surface hover:bg-surface-subtle disabled:opacity-40 transition-colors"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="text-xs font-bold text-on-surface px-2">
              {currentPage} / {totalPages}
            </span>
            <button
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              disabled={currentPage >= totalPages || isLoading}
              className="p-2 rounded-lg border border-border-neutral text-on-surface hover:bg-surface-subtle disabled:opacity-40 transition-colors"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
