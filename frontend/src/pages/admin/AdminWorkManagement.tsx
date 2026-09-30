import React, { useState, useEffect, useCallback } from 'react';
import {
  Briefcase,
  Play,
  CheckCircle,
  Clock,
  Search,
  Users,
  Calendar,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
  RotateCcw,
  Eye,
  AlertCircle,
  Building,
  Check,
  UserCheck,
  UserX,
} from 'lucide-react';
import { StatusBadge } from '../../components/admin/StatusBadge';
import { WorkActionModal, type WorkActionType } from '../../components/admin/WorkActionModal';
import { ProjectWorkersModal } from '../../components/admin/ProjectWorkersModal';
import {
  adminApi,
  type ProjectAllocationResponse,
  type ProjectAllocationListResponse,
  type Project,
} from '../../services/adminApi';

export const AdminWorkManagement: React.FC = () => {
  const [allocations, setAllocations] = useState<ProjectAllocationResponse[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [total, setTotal] = useState<number>(0);
  const [totalPages, setTotalPages] = useState<number>(1);
  const [page, setPage] = useState<number>(1);
  const [pageSize] = useState<number>(15);

  // Filters
  const [search, setSearch] = useState<string>('');
  const [selectedProjectId, setSelectedProjectId] = useState<string>('all');
  const [workStatusFilter, setWorkStatusFilter] = useState<string>('all');
  const [attendanceFilter, setAttendanceFilter] = useState<string>('all');

  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  // Modals
  const [selectedAllocation, setSelectedAllocation] = useState<ProjectAllocationResponse | null>(null);
  const [actionType, setActionType] = useState<WorkActionType>('START_WORK');
  const [isActionModalOpen, setIsActionModalOpen] = useState<boolean>(false);

  const [projectForWorkersModal, setProjectForWorkersModal] = useState<{ id: number; name: string } | null>(null);
  const [detailAllocation, setDetailAllocation] = useState<ProjectAllocationResponse | null>(null);

  // Fetch active projects for filter dropdown
  useEffect(() => {
    adminApi.getProjects({ pageSize: 100 }).then((res) => {
      setProjects(res.items);
    }).catch(() => {});
  }, []);

  const fetchAllocations = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const projId = selectedProjectId !== 'all' ? parseInt(selectedProjectId, 10) : undefined;
      const data: ProjectAllocationListResponse = await adminApi.getAllocations({
        page,
        pageSize,
        projectId: projId,
        workStatus: workStatusFilter !== 'all' ? workStatusFilter : undefined,
        search: search.trim() || undefined,
      });

      let filtered = data.items;
      if (attendanceFilter !== 'all') {
        filtered = filtered.filter((a) => a.attendance_status === attendanceFilter);
      }

      setAllocations(filtered);
      setTotal(data.total);
      setTotalPages(data.total_pages);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to fetch allocations';
      setError(msg);
      setAllocations([]);
      setTotal(0);
    } finally {
      setIsLoading(false);
    }
  }, [page, pageSize, selectedProjectId, workStatusFilter, attendanceFilter, search]);

  useEffect(() => {
    fetchAllocations();
  }, [fetchAllocations]);

  const handleResetFilters = () => {
    setSearch('');
    setSelectedProjectId('all');
    setWorkStatusFilter('all');
    setAttendanceFilter('all');
    setPage(1);
  };

  const handleOpenAction = (allocation: ProjectAllocationResponse, type: WorkActionType) => {
    setSelectedAllocation(allocation);
    setActionType(type);
    setIsActionModalOpen(true);
  };

  const handleActionSuccess = (updated: ProjectAllocationResponse) => {
    setAllocations((prev) => prev.map((a) => (a.id === updated.id ? updated : a)));
    if (detailAllocation && detailAllocation.id === updated.id) {
      setDetailAllocation(updated);
    }
    fetchAllocations();
  };

  // Metrics derived from current list
  const countSelected = allocations.filter((a) => a.work_status === 'SELECTED').length;
  const countWorking = allocations.filter((a) => a.work_status === 'WORKING').length;
  const countCompleted = allocations.filter((a) => a.work_status === 'COMPLETED').length;
  const countPresent = allocations.filter((a) => a.attendance_status === 'PRESENT').length;
  const countAbsent = allocations.filter((a) => a.attendance_status === 'ABSENT').length;

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-on-surface tracking-tight font-display flex items-center gap-2.5">
            <Briefcase className="w-7 h-7 text-brand-forest" />
            <span>Work Execution &amp; Attendance</span>
          </h1>
          <p className="text-xs text-muted-text mt-1">
            Track selected trainers, authorize work execution, monitor session attendance, and finalize completion records.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={fetchAllocations}
            disabled={isLoading}
            className="px-3.5 py-2 rounded-xl text-xs font-bold text-muted-text hover:text-on-surface hover:bg-white border border-border-neutral transition-colors flex items-center gap-1.5 shadow-2xs"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* Summary KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5">
        <div className="p-4 rounded-2xl bg-white border border-border-neutral shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-muted-text uppercase tracking-wider">Selected</span>
            <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-800 flex items-center justify-center font-bold text-xs">
              <Users className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-extrabold text-on-surface mt-2">{countSelected}</div>
          <div className="text-[11px] text-muted-text mt-0.5">Awaiting work start</div>
        </div>

        <div className="p-4 rounded-2xl bg-white border border-border-neutral shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-muted-text uppercase tracking-wider">Working</span>
            <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-800 flex items-center justify-center font-bold text-xs">
              <Play className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-extrabold text-emerald-800 mt-2">{countWorking}</div>
          <div className="text-[11px] text-muted-text mt-0.5">In-progress execution</div>
        </div>

        <div className="p-4 rounded-2xl bg-white border border-border-neutral shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-muted-text uppercase tracking-wider">Present</span>
            <div className="w-8 h-8 rounded-lg bg-teal-50 text-teal-800 flex items-center justify-center font-bold text-xs">
              <UserCheck className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-extrabold text-teal-800 mt-2">{countPresent}</div>
          <div className="text-[11px] text-muted-text mt-0.5">Marked present</div>
        </div>

        <div className="p-4 rounded-2xl bg-white border border-border-neutral shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-muted-text uppercase tracking-wider">Absent</span>
            <div className="w-8 h-8 rounded-lg bg-rose-50 text-rose-800 flex items-center justify-center font-bold text-xs">
              <UserX className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-extrabold text-rose-800 mt-2">{countAbsent}</div>
          <div className="text-[11px] text-muted-text mt-0.5">Attendance absent</div>
        </div>

        <div className="p-4 rounded-2xl bg-white border border-border-neutral shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-muted-text uppercase tracking-wider">Completed</span>
            <div className="w-8 h-8 rounded-lg bg-purple-50 text-purple-800 flex items-center justify-center font-bold text-xs">
              <CheckCircle className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-extrabold text-purple-900 mt-2">{countCompleted}</div>
          <div className="text-[11px] text-muted-text mt-0.5">Session concluded</div>
        </div>
      </div>

      {/* Filter Toolbar */}
      <div className="p-4 rounded-2xl bg-white border border-border-neutral shadow-2xs space-y-3">
        <div className="flex flex-col md:flex-row items-center gap-3">
          {/* Search Input */}
          <div className="relative flex-1 w-full">
            <Search className="w-4 h-4 text-muted-text absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by candidate name, email, or project..."
              className="w-full pl-9 pr-4 py-2 text-xs rounded-xl border border-border-neutral bg-surface-subtle focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand-forest/20 focus:border-brand-forest"
            />
          </div>

          {/* Project Filter */}
          <div className="w-full md:w-56">
            <select
              value={selectedProjectId}
              onChange={(e) => setSelectedProjectId(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-xl border border-border-neutral bg-surface-subtle focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand-forest/20 focus:border-brand-forest font-medium text-on-surface"
            >
              <option value="all">All Projects</option>
              {projects.map((p) => (
                <option key={p.id} value={p.id.toString()}>
                  {p.name} ({p.institution})
                </option>
              ))}
            </select>
          </div>

          {/* Work Status Filter */}
          <div className="w-full md:w-44">
            <select
              value={workStatusFilter}
              onChange={(e) => setWorkStatusFilter(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-xl border border-border-neutral bg-surface-subtle focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand-forest/20 focus:border-brand-forest font-medium text-on-surface"
            >
              <option value="all">All Work States</option>
              <option value="SELECTED">SELECTED</option>
              <option value="WORKING">WORKING</option>
              <option value="COMPLETED">COMPLETED</option>
            </select>
          </div>

          {/* Attendance Status Filter */}
          <div className="w-full md:w-44">
            <select
              value={attendanceFilter}
              onChange={(e) => setAttendanceFilter(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-xl border border-border-neutral bg-surface-subtle focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand-forest/20 focus:border-brand-forest font-medium text-on-surface"
            >
              <option value="all">All Attendance</option>
              <option value="PRESENT">PRESENT</option>
              <option value="ABSENT">ABSENT</option>
              <option value="PENDING">PENDING</option>
            </select>
          </div>

          {/* Reset Filters */}
          <button
            onClick={handleResetFilters}
            className="p-2 rounded-xl text-muted-text hover:text-on-surface hover:bg-surface-subtle border border-border-neutral transition-colors shrink-0"
            title="Reset Filters"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Main Allocations Table */}
      <div className="bg-white rounded-2xl border border-border-neutral shadow-2xs overflow-hidden">
        {isLoading && allocations.length === 0 ? (
          <div className="py-20 text-center space-y-3">
            <div className="w-8 h-8 border-3 border-brand-forest border-t-transparent rounded-full animate-spin mx-auto" />
            <p className="text-xs font-semibold text-muted-text">Loading work execution records...</p>
          </div>
        ) : error ? (
          <div className="p-6 text-center text-xs text-rose-600 space-y-2">
            <AlertCircle className="w-6 h-6 mx-auto text-rose-500" />
            <p>{error}</p>
          </div>
        ) : allocations.length === 0 ? (
          <div className="py-20 text-center space-y-3">
            <Users className="w-10 h-10 text-muted-text/40 mx-auto" />
            <h3 className="text-sm font-bold text-on-surface">No Allocation Records Found</h3>
            <p className="text-xs text-muted-text max-w-sm mx-auto">
              No selected candidates match the selected filters. Select candidates from Candidate Rankings to initiate work tracking.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-surface-subtle text-muted-text font-bold uppercase tracking-wider border-b border-border-neutral">
                <tr>
                  <th className="px-5 py-3.5">Candidate</th>
                  <th className="px-5 py-3.5">Project &amp; Schedule</th>
                  <th className="px-5 py-3.5">Attendance</th>
                  <th className="px-5 py-3.5">Work Status</th>
                  <th className="px-5 py-3.5">Execution Timeline</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-neutral">
                {allocations.map((alloc) => {
                  const isSelected = alloc.work_status === 'SELECTED';
                  const isWorking = alloc.work_status === 'WORKING';
                  const isCompleted = alloc.work_status === 'COMPLETED';

                  return (
                    <tr key={alloc.id} className="hover:bg-surface-subtle/40 transition-colors group">
                      {/* Candidate Column */}
                      <td className="px-5 py-4">
                        <div className="font-extrabold text-on-surface text-sm">
                          {alloc.candidate_name}
                        </div>
                        <div className="text-xs text-muted-text mt-0.5">{alloc.candidate_email}</div>
                        {alloc.candidate_phone && (
                          <div className="text-[11px] text-muted-text">{alloc.candidate_phone}</div>
                        )}
                        <div className="text-[10px] text-brand-dark/70 font-mono mt-1 font-semibold">
                          Allocation #{alloc.id}
                        </div>
                      </td>

                      {/* Project Column */}
                      <td className="px-5 py-4">
                        <div className="font-bold text-on-surface text-xs flex items-center gap-1.5">
                          <span>{alloc.project_name}</span>
                          <button
                            onClick={() =>
                              setProjectForWorkersModal({
                                id: alloc.project_id,
                                name: alloc.project_name || 'Project',
                              })
                            }
                            className="p-1 rounded-md text-brand-forest hover:bg-brand-forest/10 transition-colors"
                            title="Open Project Workers View"
                          >
                            <Users className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        <div className="text-xs text-muted-text flex items-center gap-1 mt-0.5">
                          <Building className="w-3 h-3 text-muted-text" />
                          <span>{alloc.institution}</span>
                          {alloc.domain && (
                            <span className="text-[10px] px-1.5 py-0.5 rounded bg-brand-leaf/20 text-brand-dark font-semibold">
                              {alloc.domain}
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-muted-text flex items-center gap-1 mt-1 font-medium">
                          <Calendar className="w-3 h-3 text-muted-text" />
                          <span>
                            {alloc.work_date} ({alloc.work_time})
                          </span>
                        </div>
                      </td>

                      {/* Attendance Column */}
                      <td className="px-5 py-4">
                        <div className="space-y-1">
                          <StatusBadge status={alloc.attendance_status} />
                          {alloc.attendance_status === 'ABSENT' && (
                            <span className="block text-[10px] text-rose-700 font-bold">
                              Absent from session
                            </span>
                          )}
                        </div>
                      </td>

                      {/* Work Status Column */}
                      <td className="px-5 py-4">
                        <StatusBadge status={alloc.work_status} />
                      </td>

                      {/* Timeline Column */}
                      <td className="px-5 py-4 text-[11px] text-muted-text space-y-1">
                        <div>
                          <span className="font-semibold text-on-surface">Selected: </span>
                          {new Date(alloc.allocated_at).toLocaleDateString([], { month: 'short', day: 'numeric' })}
                        </div>
                        {alloc.started_at && (
                          <div>
                            <span className="font-semibold text-emerald-800">Started: </span>
                            {new Date(alloc.started_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </div>
                        )}
                        {alloc.completed_at && (
                          <div>
                            <span className="font-semibold text-purple-900">Completed: </span>
                            {new Date(alloc.completed_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </div>
                        )}
                      </td>

                      {/* Actions Column */}
                      <td className="px-5 py-4 text-right space-x-1.5 whitespace-nowrap">
                        {/* Attendance Update Button */}
                        <button
                          onClick={() => handleOpenAction(alloc, 'RECORD_ATTENDANCE')}
                          className="px-2.5 py-1.5 rounded-lg text-xs font-bold text-amber-900 bg-amber-50 hover:bg-amber-100 border border-amber-300 transition-colors inline-flex items-center gap-1"
                          title="Record Attendance"
                        >
                          <Clock className="w-3.5 h-3.5" />
                          <span>Attendance</span>
                        </button>

                        {/* Start Work Button for SELECTED */}
                        {isSelected && (
                          <button
                            onClick={() => handleOpenAction(alloc, 'START_WORK')}
                            className="px-3 py-1.5 rounded-lg text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 transition-all inline-flex items-center gap-1.5 shadow-xs"
                            title="Start Work Execution"
                          >
                            <Play className="w-3.5 h-3.5" />
                            <span>Start Work</span>
                          </button>
                        )}

                        {/* Complete Work Button for WORKING */}
                        {isWorking && (
                          <button
                            onClick={() => handleOpenAction(alloc, 'COMPLETE_WORK')}
                            className="px-3 py-1.5 rounded-lg text-xs font-bold text-white bg-purple-700 hover:bg-purple-800 transition-all inline-flex items-center gap-1.5 shadow-xs"
                            title="Mark Work Completed"
                          >
                            <CheckCircle className="w-3.5 h-3.5" />
                            <span>Complete</span>
                          </button>
                        )}

                        {/* Completed state badge */}
                        {isCompleted && (
                          <span className="px-2.5 py-1.5 rounded-lg text-xs font-bold text-teal-900 bg-teal-50 border border-teal-200 inline-flex items-center gap-1">
                            <Check className="w-3.5 h-3.5" />
                            <span>Finished</span>
                          </span>
                        )}

                        {/* Detail Inspector Button */}
                        <button
                          onClick={() => setDetailAllocation(alloc)}
                          className="p-1.5 rounded-lg text-muted-text hover:text-on-surface hover:bg-surface-subtle border border-border-neutral transition-colors inline-flex items-center"
                          title="Inspect Allocation Details"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination Bar */}
        <div className="px-5 py-3.5 bg-surface-subtle border-t border-border-neutral flex items-center justify-between">
          <div className="text-xs text-muted-text">
            Showing <span className="font-bold text-on-surface">{allocations.length}</span> of{' '}
            <span className="font-bold text-on-surface">{total}</span> allocations
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page <= 1}
              className="px-3 py-1.5 rounded-lg text-xs font-bold text-muted-text hover:text-on-surface bg-white border border-border-neutral disabled:opacity-40 transition-colors flex items-center gap-1"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
              <span>Prev</span>
            </button>
            <span className="text-xs font-bold text-on-surface px-2">
              Page {page} of {totalPages}
            </span>
            <button
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={page >= totalPages}
              className="px-3 py-1.5 rounded-lg text-xs font-bold text-muted-text hover:text-on-surface bg-white border border-border-neutral disabled:opacity-40 transition-colors flex items-center gap-1"
            >
              <span>Next</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Action Modal (Start / Attendance / Complete) */}
      <WorkActionModal
        isOpen={isActionModalOpen}
        onClose={() => setIsActionModalOpen(false)}
        allocation={selectedAllocation}
        actionType={actionType}
        onSuccess={handleActionSuccess}
      />

      {/* Project Workers Modal */}
      {projectForWorkersModal && (
        <ProjectWorkersModal
          isOpen={Boolean(projectForWorkersModal)}
          onClose={() => setProjectForWorkersModal(null)}
          projectId={projectForWorkersModal.id}
          projectName={projectForWorkersModal.name}
          onAllocationUpdated={fetchAllocations}
        />
      )}

      {/* Detailed Allocation Inspector Modal */}
      {detailAllocation && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full shadow-2xl border border-border-neutral overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="px-6 py-4 bg-brand-dark text-white flex items-center justify-between">
              <div>
                <h3 className="font-display font-extrabold text-base text-white">
                  Allocation #{detailAllocation.id} Details
                </h3>
                <p className="text-xs text-white/70">{detailAllocation.candidate_name}</p>
              </div>
              <button
                onClick={() => setDetailAllocation(null)}
                className="p-1.5 rounded-lg text-white/80 hover:text-white hover:bg-white/10"
              >
                &times;
              </button>
            </div>
            <div className="p-6 space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-3 p-3.5 rounded-xl bg-surface-subtle border border-border-neutral">
                <div>
                  <span className="font-bold text-muted-text block uppercase text-[10px]">Work Status</span>
                  <StatusBadge status={detailAllocation.work_status} className="mt-1" />
                </div>
                <div>
                  <span className="font-bold text-muted-text block uppercase text-[10px]">Attendance</span>
                  <StatusBadge status={detailAllocation.attendance_status} className="mt-1" />
                </div>
                <div>
                  <span className="font-bold text-muted-text block uppercase text-[10px]">Started At</span>
                  <span className="font-medium text-on-surface">
                    {detailAllocation.started_at ? new Date(detailAllocation.started_at).toLocaleString() : '—'}
                  </span>
                </div>
                <div>
                  <span className="font-bold text-muted-text block uppercase text-[10px]">Started By</span>
                  <span className="font-medium text-on-surface">{detailAllocation.started_by || '—'}</span>
                </div>
                <div>
                  <span className="font-bold text-muted-text block uppercase text-[10px]">Completed At</span>
                  <span className="font-medium text-on-surface">
                    {detailAllocation.completed_at ? new Date(detailAllocation.completed_at).toLocaleString() : '—'}
                  </span>
                </div>
                <div>
                  <span className="font-bold text-muted-text block uppercase text-[10px]">Completed By</span>
                  <span className="font-medium text-on-surface">{detailAllocation.completed_by || '—'}</span>
                </div>
              </div>

              {detailAllocation.completion_notes && (
                <div className="p-3.5 rounded-xl bg-teal-50 border border-teal-200">
                  <span className="font-bold text-teal-950 block mb-1">Completion Notes:</span>
                  <p className="text-teal-900 leading-relaxed">{detailAllocation.completion_notes}</p>
                </div>
              )}

              {detailAllocation.admin_notes && (
                <div className="p-3.5 rounded-xl bg-surface-subtle border border-border-neutral">
                  <span className="font-bold text-on-surface block mb-1">Audit / Admin Log:</span>
                  <p className="text-muted-text whitespace-pre-line leading-relaxed">
                    {detailAllocation.admin_notes}
                  </p>
                </div>
              )}
            </div>
            <div className="px-6 py-3 bg-surface-subtle border-t border-border-neutral flex justify-end">
              <button
                onClick={() => setDetailAllocation(null)}
                className="px-4 py-2 rounded-xl text-xs font-bold text-muted-text hover:text-on-surface hover:bg-white border border-border-neutral"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
