import React, { useState, useEffect, useCallback } from 'react';
import {
  Sparkles,
  Search,
  Filter,
  Eye,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { StatusBadge } from '../../components/admin/StatusBadge';
import { InterviewDetailModal } from '../../components/admin/InterviewDetailModal';
import {
  adminApi,
  type AdminInterviewListItem,
  type AdminInterviewListResponse,
} from '../../services/adminApi';

export const AdminInterviews: React.FC = () => {
  const [interviews, setInterviews] = useState<AdminInterviewListItem[]>([]);
  const [total, setTotal] = useState<number>(0);
  const [totalPages, setTotalPages] = useState<number>(1);
  const [page, setPage] = useState<number>(1);
  const [pageSize] = useState<number>(15);

  const [search, setSearch] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [selectedInterviewId, setSelectedInterviewId] = useState<number | null>(null);

  const fetchInterviews = useCallback(async () => {
    setIsLoading(true);
    try {
      const data: AdminInterviewListResponse = await adminApi.getInterviews({
        page,
        pageSize,
        status: statusFilter,
        search,
      });
      setInterviews(data.items);
      setTotal(data.total);
      setTotalPages(data.total_pages);
    } catch {
      setInterviews([]);
      setTotal(0);
      setTotalPages(1);
    } finally {
      setIsLoading(false);
    }
  }, [page, pageSize, statusFilter, search]);

  useEffect(() => {
    fetchInterviews();
  }, [fetchInterviews]);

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
            AI Interview Sessions
          </h2>
          <p className="text-sm text-muted-text mt-1">
            Monitor candidate interview progress, inspect submitted pedagogical responses, and review topic explanations.
          </p>
        </div>
      </div>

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
            placeholder="Search by candidate name, email, project, or domain..."
            className="w-full pl-10 pr-4 py-2 text-xs rounded-lg border border-border-neutral bg-surface-subtle text-on-surface placeholder:text-muted-text focus:outline-none focus:bg-white focus:border-brand-forest focus:ring-1 focus:ring-brand-forest"
          />
        </div>

        {/* Dropdowns */}
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center space-x-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-muted-text flex items-center gap-1">
              <Filter className="w-3 h-3" /> Status:
            </span>
            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
              className="px-3 py-2 text-xs rounded-lg border border-border-neutral bg-surface-subtle font-semibold text-on-surface focus:outline-none focus:bg-white focus:border-brand-forest"
            >
              <option value="all">All Statuses</option>
              <option value="STARTED">Started</option>
              <option value="IN_PROGRESS">In Progress</option>
              <option value="TOPIC_EXPLANATION">Topic Explanation</option>
              <option value="COMPLETED">Completed</option>
            </select>
          </div>

          <button
            onClick={() => {
              setSearch('');
              setStatusFilter('all');
              setPage(1);
            }}
            className="p-2 text-xs text-muted-text hover:text-on-surface hover:bg-surface-subtle rounded-lg border border-border-neutral transition-colors"
            title="Reset Filters"
          >
            Reset
          </button>
        </div>
      </div>

      {/* Table view */}
      {isLoading ? (
        <div className="bg-white border border-border-neutral rounded-xl p-16 text-center shadow-subtle">
          <div className="inline-block w-8 h-8 border-3 border-brand-forest border-t-transparent rounded-full animate-spin mb-3" />
          <p className="text-muted-text text-sm font-medium">Loading interview sessions...</p>
        </div>
      ) : interviews.length === 0 ? (
        <div className="bg-white border border-border-neutral rounded-xl p-16 text-center shadow-subtle">
          <div className="w-14 h-14 rounded-full bg-surface-leaf border border-border-neutral flex items-center justify-center mx-auto mb-3 text-brand-forest">
            <Sparkles className="w-7 h-7" />
          </div>
          <h3 className="text-base font-display font-bold text-on-surface">
            No interview sessions found
          </h3>
          <p className="text-muted-text text-sm mt-1 max-w-sm mx-auto leading-relaxed">
            Candidates who have confirmed availability and accessed their secure interview links will appear here.
          </p>
        </div>
      ) : (
        <div className="bg-white border border-border-neutral rounded-xl overflow-hidden shadow-subtle">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-surface-subtle border-b border-border-neutral text-[11px] font-bold uppercase tracking-wider text-muted-text">
                  <th className="py-3.5 px-4">Candidate</th>
                  <th className="py-3.5 px-4">Project / Domain</th>
                  <th className="py-3.5 px-4">Session Status</th>
                  <th className="py-3.5 px-4">STT</th>
                  <th className="py-3.5 px-4">Evaluation</th>
                  <th className="py-3.5 px-4">Score</th>
                  <th className="py-3.5 px-4">Progression</th>
                  <th className="py-3.5 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-subtle text-sm">
                {interviews.map((it) => (
                  <tr
                    key={it.id}
                    onClick={() => setSelectedInterviewId(it.id)}
                    className="hover:bg-surface-subtle/70 transition-colors cursor-pointer group"
                  >
                    <td className="py-3.5 px-4">
                      <div className="font-bold text-on-surface group-hover:text-brand-forest transition-colors">
                        {it.candidate_name}
                      </div>
                      <div className="text-xs text-muted-text">{it.candidate_email}</div>
                      <div className="text-[10px] text-muted-text/80 font-mono mt-0.5">
                        {formatDateTime(it.started_at || it.created_at)}
                      </div>
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="font-semibold text-on-surface max-w-[150px] truncate">
                        {it.project_name || 'Technical Opportunity'}
                      </div>
                      <span className="inline-block px-1.5 py-0.2 rounded text-[10px] font-bold uppercase tracking-wider bg-surface-leaf text-brand-forest border border-brand-leaf/30 mt-0.5">
                        {it.domain}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <StatusBadge status={it.interview_status} type="interview" />
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <span
                        className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full border ${
                          (it.stt_status || '').toUpperCase() === 'COMPLETED'
                            ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                            : (it.stt_status || '').toUpperCase() === 'PROCESSING'
                            ? 'bg-amber-50 text-amber-800 border-amber-200 animate-pulse'
                            : (it.stt_status || '').toUpperCase() === 'FAILED'
                            ? 'bg-rose-50 text-rose-800 border-rose-200'
                            : 'bg-slate-100 text-slate-600 border-slate-200'
                        }`}
                      >
                        {it.stt_status || 'PENDING'}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <span
                        className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full border ${
                          (it.evaluation_status || '').toUpperCase() === 'COMPLETED'
                            ? 'bg-emerald-50 text-emerald-800 border-emerald-200 font-bold'
                            : (it.evaluation_status || '').toUpperCase() === 'PROCESSING'
                            ? 'bg-amber-50 text-amber-800 border-amber-200 animate-pulse'
                            : (it.evaluation_status || '').toUpperCase() === 'FAILED'
                            ? 'bg-rose-50 text-rose-800 border-rose-200'
                            : 'bg-slate-100 text-slate-600 border-slate-200'
                        }`}
                      >
                        {it.evaluation_status || 'PENDING'}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      {it.total_score !== null && it.total_score !== undefined ? (
                        <div className="flex items-baseline gap-0.5 font-mono">
                          <span className="font-extrabold text-sm text-brand-forest">
                            {it.total_score}
                          </span>
                          <span className="text-[10px] text-muted-text">/100</span>
                        </div>
                      ) : (
                        <span className="text-muted-text font-mono text-xs">—</span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <span className="font-mono text-xs font-bold text-on-surface">
                        Step {it.current_step}/{it.total_steps}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedInterviewId(it.id);
                        }}
                        className="inline-flex items-center space-x-1 px-2.5 py-1.5 rounded-lg text-xs font-bold text-brand-forest bg-surface-leaf hover:bg-brand-forest hover:text-white border border-border-neutral transition-all shadow-subtle"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>Inspect</span>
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
                Page {page} of {totalPages} ({total} interview sessions)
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

      {/* Inspection Modal */}
      {selectedInterviewId && (
        <InterviewDetailModal
          interviewId={selectedInterviewId}
          onClose={() => setSelectedInterviewId(null)}
        />
      )}
    </div>
  );
};
export default AdminInterviews;
