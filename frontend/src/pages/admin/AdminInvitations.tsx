import React, { useState, useEffect, useCallback } from 'react';
import {
  Send,
  CheckCircle2,
  AlertCircle,
  Search,
  RotateCw,
  ChevronLeft,
  ChevronRight,
  Filter,
} from 'lucide-react';
import { StatusBadge } from '../../components/admin/StatusBadge';
import {
  adminApi,
  type CandidateInvitationResponse,
  type InvitationListResponse,
} from '../../services/adminApi';

export const AdminInvitations: React.FC = () => {
  const [invitations, setInvitations] = useState<CandidateInvitationResponse[]>([]);
  const [total, setTotal] = useState<number>(0);
  const [totalPages, setTotalPages] = useState<number>(1);
  const [page, setPage] = useState<number>(1);
  const [pageSize] = useState<number>(15);

  const [search, setSearch] = useState<string>('');
  const [availabilityStatus, setAvailabilityStatus] = useState<string>('all');
  const [invitationStatus, setInvitationStatus] = useState<string>('all');

  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [resendingId, setResendingId] = useState<number | null>(null);
  const [actionNotice, setActionNotice] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);

  const fetchInvitations = useCallback(async () => {
    setIsLoading(true);
    setActionNotice(null);
    try {
      const data: InvitationListResponse = await adminApi.getInvitations({
        page,
        pageSize,
        availabilityStatus,
        invitationStatus,
        search,
      });
      setInvitations(data.items);
      setTotal(data.total);
      setTotalPages(data.total_pages);
    } catch {
      setInvitations([]);
      setTotal(0);
      setTotalPages(1);
    } finally {
      setIsLoading(false);
    }
  }, [page, pageSize, availabilityStatus, invitationStatus, search]);

  useEffect(() => {
    fetchInvitations();
  }, [fetchInvitations]);

  const handleResend = async (invitationId: number) => {
    setResendingId(invitationId);
    setActionNotice(null);
    try {
      await adminApi.resendInvitation(invitationId);
      setActionNotice({
        msg: `Invitation #${invitationId} resent successfully. Availability token has been refreshed.`,
        type: 'success',
      });
      fetchInvitations();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to resend invitation.';
      setActionNotice({ msg, type: 'error' });
    } finally {
      setResendingId(null);
    }
  };

  const formatDateTime = (isoString?: string | null) => {
    if (!isoString) return '—';
    try {
      const d = new Date(isoString);
      return `${d.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
      })} ${d.toLocaleTimeString('en-US', {
        hour: '2-digit',
        minute: '2-digit',
      })}`;
    } catch {
      return isoString;
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl sm:text-3xl font-display font-extrabold text-on-surface tracking-tight">
            Trainer Opportunities &amp; Availability
          </h2>
          <p className="text-sm text-muted-text mt-1">
            Track trainer project invitations, monitor candidate availability confirmations, and manage engagement schedules.
          </p>
        </div>
      </div>

      {actionNotice && (
        <div
          className={`p-4 rounded-xl text-xs font-semibold flex items-center space-x-2.5 border animate-shake ${
            actionNotice.type === 'success'
              ? 'bg-surface-leaf text-brand-dark border-brand-leaf/40'
              : 'bg-rose-50 text-rose-800 border-rose-200'
          }`}
        >
          {actionNotice.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 text-brand-forest flex-shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 text-rose-600 flex-shrink-0" />
          )}
          <span>{actionNotice.msg}</span>
        </div>
      )}

      {/* Filter and Search Bar */}
      <div className="bg-white border border-border-neutral rounded-xl p-4 shadow-subtle flex flex-col md:flex-row md:items-center justify-between gap-3">
        {/* Search */}
        <div className="relative flex-1 min-w-[240px]">
          <Search className="w-4 h-4 text-muted-text absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search candidate, email, project, or institution..."
            className="w-full pl-10 pr-4 py-2 text-xs rounded-lg border border-border-neutral bg-surface-subtle text-on-surface placeholder:text-muted-text focus:outline-none focus:bg-white focus:border-brand-forest focus:ring-1 focus:ring-brand-forest"
          />
        </div>

        {/* Dropdowns */}
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center space-x-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-muted-text flex items-center gap-1">
              <Filter className="w-3 h-3" /> Availability:
            </span>
            <select
              value={availabilityStatus}
              onChange={(e) => {
                setAvailabilityStatus(e.target.value);
                setPage(1);
              }}
              className="px-3 py-2 text-xs rounded-lg border border-border-neutral bg-surface-subtle font-semibold text-on-surface focus:outline-none focus:bg-white focus:border-brand-forest"
            >
              <option value="all">All Statuses</option>
              <option value="PENDING">Pending</option>
              <option value="AVAILABLE">Available</option>
              <option value="NOT_AVAILABLE">Not Available</option>
              <option value="NO_RESPONSE">No Response</option>
            </select>
          </div>

          <button
            onClick={() => {
              setSearch('');
              setAvailabilityStatus('all');
              setInvitationStatus('all');
              setPage(1);
            }}
            className="p-2 text-xs text-muted-text hover:text-on-surface hover:bg-surface-subtle rounded-lg border border-border-neutral transition-colors"
            title="Reset Filters"
          >
            Reset
          </button>
        </div>
      </div>

      {/* Invitations Table */}
      {isLoading ? (
        <div className="bg-white border border-border-neutral rounded-xl p-16 text-center shadow-subtle">
          <div className="inline-block w-8 h-8 border-3 border-brand-forest border-t-transparent rounded-full animate-spin mb-3" />
          <p className="text-muted-text text-sm font-medium">Loading opportunity invitations...</p>
        </div>
      ) : invitations.length === 0 ? (
        <div className="bg-white border border-border-neutral rounded-xl p-16 text-center shadow-subtle">
          <div className="w-14 h-14 rounded-full bg-surface-leaf border border-border-neutral flex items-center justify-center mx-auto mb-3 text-brand-forest">
            <Send className="w-7 h-7" />
          </div>
          <h3 className="text-base font-display font-bold text-on-surface">
            No opportunity invitations found
          </h3>
          <p className="text-muted-text text-sm mt-1 max-w-sm mx-auto leading-relaxed">
            No invitations match your filter criteria. Select candidates from the Applications view to dispatch work opportunities.
          </p>
        </div>
      ) : (
        <div className="bg-white border border-border-neutral rounded-xl overflow-hidden shadow-subtle">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-surface-subtle border-b border-border-neutral text-[11px] font-bold uppercase tracking-wider text-muted-text">
                  <th className="py-3.5 px-4">Candidate</th>
                  <th className="py-3.5 px-4">Project</th>
                  <th className="py-3.5 px-4">Institution</th>
                  <th className="py-3.5 px-4">Domain</th>
                  <th className="py-3.5 px-4">Work Date</th>
                  <th className="py-3.5 px-4">Work Time</th>
                  <th className="py-3.5 px-4">Sent Time</th>
                  <th className="py-3.5 px-4">Invitation</th>
                  <th className="py-3.5 px-4">Availability</th>
                  <th className="py-3.5 px-4">Response Time</th>
                  <th className="py-3.5 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-subtle text-sm">
                {invitations.map((inv) => (
                  <tr key={inv.id} className="hover:bg-surface-subtle/70 transition-colors">
                    <td className="py-3.5 px-4">
                      <div className="font-bold text-on-surface">{inv.candidate_name}</div>
                      <div className="text-xs text-muted-text flex items-center gap-1.5 mt-0.5">
                        <span>{inv.candidate_email}</span>
                      </div>
                    </td>
                    <td className="py-3.5 px-4 font-semibold text-on-surface max-w-[160px] truncate" title={inv.project_name}>
                      {inv.project_name}
                    </td>
                    <td className="py-3.5 px-4 text-xs text-on-surface-variant max-w-[140px] truncate" title={inv.institution}>
                      {inv.institution}
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <span className="inline-block px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-surface-leaf text-brand-forest border border-brand-leaf/30">
                        {inv.domain}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-xs font-semibold text-on-surface whitespace-nowrap">
                      {inv.work_date}
                    </td>
                    <td className="py-3.5 px-4 text-xs text-muted-text whitespace-nowrap">
                      {inv.work_time}
                    </td>
                    <td className="py-3.5 px-4 text-xs text-muted-text whitespace-nowrap">
                      {formatDateTime(inv.sent_at || inv.created_at)}
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <StatusBadge status={inv.invitation_status} />
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <StatusBadge status={inv.availability_status} />
                    </td>
                    <td className="py-3.5 px-4 text-xs text-muted-text whitespace-nowrap">
                      {formatDateTime(inv.availability_responded_at)}
                    </td>
                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      <button
                        onClick={() => handleResend(inv.id)}
                        disabled={resendingId === inv.id}
                        title="Resend invitation email with refreshed security token"
                        className="inline-flex items-center space-x-1.5 px-2.5 py-1 rounded-lg text-xs font-bold text-brand-forest bg-surface-leaf hover:bg-brand-forest hover:text-white border border-border-neutral transition-colors shadow-subtle disabled:opacity-50"
                      >
                        <RotateCw className={`w-3.5 h-3.5 ${resendingId === inv.id ? 'animate-spin' : ''}`} />
                        <span>Resend</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="p-4 border-t border-border-neutral bg-surface-subtle flex items-center justify-between">
              <p className="text-xs text-muted-text font-medium">
                Page {page} of {totalPages} ({total} invitations)
              </p>
              <div className="flex items-center space-x-2">
                <button
                  disabled={page <= 1}
                  onClick={() => setPage(page - 1)}
                  className="p-2 rounded-lg border border-border-neutral bg-white text-on-surface hover:bg-surface-subtle disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  disabled={page >= totalPages}
                  onClick={() => setPage(page + 1)}
                  className="p-2 rounded-lg border border-border-neutral bg-white text-on-surface hover:bg-surface-subtle disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
export default AdminInvitations;
