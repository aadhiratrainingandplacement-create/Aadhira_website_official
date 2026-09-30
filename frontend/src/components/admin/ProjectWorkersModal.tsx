import React, { useState, useEffect, useCallback } from 'react';
import {
  X,
  Users,
  Play,
  CheckCircle,
  Clock,
  Calendar,
  MapPin,
  Briefcase,
  AlertCircle,
  RefreshCw,
  Check,
} from 'lucide-react';
import {
  adminApi,
  type ProjectWorkersResponse,
  type ProjectAllocationResponse,
} from '../../services/adminApi';
import { StatusBadge } from './StatusBadge';
import { WorkActionModal, type WorkActionType } from './WorkActionModal';

interface ProjectWorkersModalProps {
  isOpen: boolean;
  onClose: () => void;
  projectId: number | null;
  projectName?: string | null;
  onAllocationUpdated?: () => void;
}

export const ProjectWorkersModal: React.FC<ProjectWorkersModalProps> = ({
  isOpen,
  onClose,
  projectId,
  projectName,
  onAllocationUpdated,
}) => {
  const [data, setData] = useState<ProjectWorkersResponse | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  // Nested action modal state
  const [selectedAllocation, setSelectedAllocation] = useState<ProjectAllocationResponse | null>(null);
  const [actionType, setActionType] = useState<WorkActionType>('START_WORK');
  const [isActionModalOpen, setIsActionModalOpen] = useState<boolean>(false);

  const fetchWorkers = useCallback(async () => {
    if (!projectId) return;
    setIsLoading(true);
    setError(null);
    try {
      const res = await adminApi.getProjectWorkers(projectId);
      setData(res);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to fetch project workers';
      setError(msg);
    } finally {
      setIsLoading(false);
    }
  }, [projectId]);

  useEffect(() => {
    if (isOpen && projectId) {
      fetchWorkers();
    }
  }, [isOpen, projectId, fetchWorkers]);

  if (!isOpen) return null;

  const handleOpenAction = (allocation: ProjectAllocationResponse, type: WorkActionType) => {
    setSelectedAllocation(allocation);
    setActionType(type);
    setIsActionModalOpen(true);
  };

  const handleActionSuccess = (updated: ProjectAllocationResponse) => {
    // Update local list
    if (data) {
      const updatedWorkers = data.workers.map((w) => (w.id === updated.id ? updated : w));
      setData({
        ...data,
        workers: updatedWorkers,
      });
      // Refetch for live re-calculated metrics
      fetchWorkers();
    }
    if (onAllocationUpdated) {
      onAllocationUpdated();
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-4xl w-full shadow-2xl border border-border-neutral overflow-hidden max-h-[90vh] flex flex-col animate-in fade-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="px-6 py-5 bg-gradient-to-r from-brand-dark to-brand-forest text-white flex items-center justify-between shrink-0">
          <div className="flex items-center space-x-3">
            <div className="p-2.5 rounded-xl bg-white/10 border border-white/20">
              <Users className="w-5 h-5 text-brand-leaf-light" />
            </div>
            <div>
              <h3 className="font-display font-extrabold text-lg text-white">
                Project Workers &amp; Execution
              </h3>
              <p className="text-xs text-white/70 font-medium">
                {data?.project.project_name || projectName || `Project #${projectId}`} &bull;{' '}
                {data?.project.institution}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={fetchWorkers}
              disabled={isLoading}
              className="p-2 rounded-lg text-white/80 hover:text-white hover:bg-white/10 transition-colors"
              title="Refresh workers"
            >
              <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
            </button>
            <button
              onClick={onClose}
              className="p-2 rounded-lg text-white/80 hover:text-white hover:bg-white/10 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Content Body */}
        <div className="p-6 overflow-y-auto space-y-6 flex-1">
          {isLoading && !data ? (
            <div className="py-16 text-center space-y-3">
              <div className="w-8 h-8 border-3 border-brand-forest border-t-transparent rounded-full animate-spin mx-auto" />
              <p className="text-xs font-semibold text-muted-text">Loading allocated workers...</p>
            </div>
          ) : error ? (
            <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-rose-500 shrink-0" />
              <span>{error}</span>
            </div>
          ) : data ? (
            <>
              {/* Project Capacity & Live Metrics Cards */}
              <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
                <div className="p-3.5 rounded-xl bg-surface-subtle border border-border-neutral text-center">
                  <span className="text-[10px] font-bold text-muted-text uppercase tracking-wider block">
                    Capacity
                  </span>
                  <span className="text-lg font-extrabold text-on-surface">
                    {data.metrics.trainers_required}
                  </span>
                </div>
                <div className="p-3.5 rounded-xl bg-blue-50 border border-blue-200 text-center">
                  <span className="text-[10px] font-bold text-blue-800 uppercase tracking-wider block">
                    Selected
                  </span>
                  <span className="text-lg font-extrabold text-blue-900">
                    {data.metrics.selected_count}
                  </span>
                </div>
                <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-center">
                  <span className="text-[10px] font-bold text-emerald-800 uppercase tracking-wider block">
                    Working
                  </span>
                  <span className="text-lg font-extrabold text-emerald-900">
                    {data.metrics.working_count}
                  </span>
                </div>
                <div className="p-3.5 rounded-xl bg-teal-50 border border-teal-200 text-center">
                  <span className="text-[10px] font-bold text-teal-800 uppercase tracking-wider block">
                    Present
                  </span>
                  <span className="text-lg font-extrabold text-teal-900">
                    {data.metrics.present_count}
                  </span>
                </div>
                <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-center">
                  <span className="text-[10px] font-bold text-rose-800 uppercase tracking-wider block">
                    Absent
                  </span>
                  <span className="text-lg font-extrabold text-rose-900">
                    {data.metrics.absent_count}
                  </span>
                </div>
                <div className="p-3.5 rounded-xl bg-purple-50 border border-purple-200 text-center">
                  <span className="text-[10px] font-bold text-purple-800 uppercase tracking-wider block">
                    Completed
                  </span>
                  <span className="text-lg font-extrabold text-purple-900">
                    {data.metrics.completed_count}
                  </span>
                </div>
                <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-center">
                  <span className="text-[10px] font-bold text-amber-800 uppercase tracking-wider block">
                    Open Slots
                  </span>
                  <span className="text-lg font-extrabold text-amber-900">
                    {data.metrics.remaining_slots}
                  </span>
                </div>
              </div>

              {/* Workers Table */}
              <div className="border border-border-neutral rounded-xl overflow-hidden shadow-2xs">
                <div className="px-4 py-3 bg-surface-subtle border-b border-border-neutral flex items-center justify-between">
                  <h4 className="text-xs font-extrabold text-on-surface uppercase tracking-wider flex items-center gap-2">
                    <Briefcase className="w-4 h-4 text-brand-forest" />
                    <span>Allocated Trainers ({data.workers.length})</span>
                  </h4>
                  <div className="flex items-center gap-3 text-xs text-muted-text">
                    <span className="flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5" />
                      {data.project.work_date}
                    </span>
                    <span className="flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5" />
                      {data.project.location}
                    </span>
                  </div>
                </div>

                {data.workers.length === 0 ? (
                  <div className="py-12 text-center text-xs text-muted-text">
                    No trainers allocated to this project yet.
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-surface-subtle/50 text-muted-text font-bold uppercase tracking-wider border-b border-border-neutral">
                        <tr>
                          <th className="px-4 py-3">Trainer</th>
                          <th className="px-4 py-3">Attendance</th>
                          <th className="px-4 py-3">Work Status</th>
                          <th className="px-4 py-3">Timeline</th>
                          <th className="px-4 py-3 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border-neutral">
                        {data.workers.map((worker) => {
                          const isSelected = worker.work_status === 'SELECTED';
                          const isWorking = worker.work_status === 'WORKING';
                          const isCompleted = worker.work_status === 'COMPLETED';

                          return (
                            <tr key={worker.id} className="hover:bg-surface-subtle/40 transition-colors">
                              <td className="px-4 py-3.5">
                                <div className="font-bold text-on-surface">{worker.candidate_name}</div>
                                <div className="text-[11px] text-muted-text">{worker.candidate_email}</div>
                                {worker.candidate_phone && (
                                  <div className="text-[10px] text-muted-text">{worker.candidate_phone}</div>
                                )}
                              </td>
                              <td className="px-4 py-3.5">
                                <StatusBadge status={worker.attendance_status} />
                              </td>
                              <td className="px-4 py-3.5">
                                <StatusBadge status={worker.work_status} />
                              </td>
                              <td className="px-4 py-3.5 text-[11px] text-muted-text space-y-0.5">
                                {worker.started_at && (
                                  <div>
                                    <span className="font-semibold text-emerald-800">Started: </span>
                                    {new Date(worker.started_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                  </div>
                                )}
                                {worker.completed_at && (
                                  <div>
                                    <span className="font-semibold text-teal-800">Completed: </span>
                                    {new Date(worker.completed_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                  </div>
                                )}
                                {!worker.started_at && !worker.completed_at && <span>Not started</span>}
                              </td>
                              <td className="px-4 py-3.5 text-right space-x-1.5 whitespace-nowrap">
                                <button
                                  onClick={() => handleOpenAction(worker, 'RECORD_ATTENDANCE')}
                                  className="px-2.5 py-1.5 rounded-lg text-[11px] font-bold text-amber-900 bg-amber-50 hover:bg-amber-100 border border-amber-300 transition-colors inline-flex items-center gap-1"
                                >
                                  <Clock className="w-3 h-3" />
                                  <span>Attendance</span>
                                </button>

                                {isSelected && (
                                  <button
                                    onClick={() => handleOpenAction(worker, 'START_WORK')}
                                    className="px-3 py-1.5 rounded-lg text-[11px] font-bold text-white bg-emerald-600 hover:bg-emerald-700 transition-colors inline-flex items-center gap-1 shadow-xs"
                                  >
                                    <Play className="w-3 h-3" />
                                    <span>Start Work</span>
                                  </button>
                                )}

                                {isWorking && (
                                  <button
                                    onClick={() => handleOpenAction(worker, 'COMPLETE_WORK')}
                                    className="px-3 py-1.5 rounded-lg text-[11px] font-bold text-white bg-teal-700 hover:bg-teal-800 transition-colors inline-flex items-center gap-1 shadow-xs"
                                  >
                                    <CheckCircle className="w-3 h-3" />
                                    <span>Mark Completed</span>
                                  </button>
                                )}

                                {isCompleted && (
                                  <span className="px-2.5 py-1 rounded-lg text-[11px] font-bold text-teal-900 bg-teal-50 border border-teal-200 inline-flex items-center gap-1">
                                    <Check className="w-3 h-3" />
                                    <span>Finished</span>
                                  </span>
                                )}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </>
          ) : null}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 bg-surface-subtle border-t border-border-neutral flex justify-end shrink-0">
          <button
            onClick={onClose}
            className="px-5 py-2 rounded-xl text-xs font-bold text-muted-text hover:text-on-surface hover:bg-white border border-border-neutral transition-colors"
          >
            Close
          </button>
        </div>
      </div>

      {/* Action Modal */}
      <WorkActionModal
        isOpen={isActionModalOpen}
        onClose={() => setIsActionModalOpen(false)}
        allocation={selectedAllocation}
        actionType={actionType}
        onSuccess={handleActionSuccess}
      />
    </div>
  );
};
