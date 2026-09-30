import React, { useState } from 'react';
import {
  X,
  Play,
  CheckCircle,
  Clock,
  UserCheck,
  UserX,
  AlertCircle,
  Calendar,
  MapPin,
} from 'lucide-react';
import { adminApi, type ProjectAllocationResponse } from '../../services/adminApi';
import { StatusBadge } from './StatusBadge';

export type WorkActionType = 'START_WORK' | 'RECORD_ATTENDANCE' | 'COMPLETE_WORK';

interface WorkActionModalProps {
  isOpen: boolean;
  onClose: () => void;
  allocation: ProjectAllocationResponse | null;
  actionType: WorkActionType;
  onSuccess: (updated: ProjectAllocationResponse) => void;
}

export const WorkActionModal: React.FC<WorkActionModalProps> = ({
  isOpen,
  onClose,
  allocation,
  actionType,
  onSuccess,
}) => {
  const [adminNotes, setAdminNotes] = useState<string>('');
  const [attendanceStatus, setAttendanceStatus] = useState<string>('PRESENT');
  const [completionNotes, setCompletionNotes] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  if (!isOpen || !allocation) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setErrorMessage(null);

    try {
      let updated: ProjectAllocationResponse;

      if (actionType === 'START_WORK') {
        updated = await adminApi.startWork(allocation.id, {
          admin_notes: adminNotes.trim() || undefined,
        });
      } else if (actionType === 'RECORD_ATTENDANCE') {
        updated = await adminApi.recordAttendance(allocation.id, {
          attendance_status: attendanceStatus,
          admin_notes: adminNotes.trim() || undefined,
        });
      } else {
        updated = await adminApi.completeWork(allocation.id, {
          completion_notes: completionNotes.trim() || undefined,
        });
      }

      onSuccess(updated);
      onClose();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'An unexpected error occurred.';
      setErrorMessage(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-lg w-full shadow-2xl border border-border-neutral overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="px-6 py-5 bg-gradient-to-r from-brand-dark to-brand-forest text-white flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="p-2.5 rounded-xl bg-white/10 border border-white/20">
              {actionType === 'START_WORK' && <Play className="w-5 h-5 text-emerald-300" />}
              {actionType === 'RECORD_ATTENDANCE' && <Clock className="w-5 h-5 text-amber-300" />}
              {actionType === 'COMPLETE_WORK' && <CheckCircle className="w-5 h-5 text-teal-300" />}
            </div>
            <div>
              <h3 className="font-display font-extrabold text-lg text-white">
                {actionType === 'START_WORK' && 'Start Work Execution'}
                {actionType === 'RECORD_ATTENDANCE' && 'Update Attendance'}
                {actionType === 'COMPLETE_WORK' && 'Mark Work Completed'}
              </h3>
              <p className="text-xs text-white/70 font-medium">
                Allocation #{allocation.id} &bull; {allocation.candidate_name}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            disabled={isSubmitting}
            className="p-1.5 rounded-lg text-white/80 hover:text-white hover:bg-white/10 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content & Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {/* Candidate & Project Context Card */}
          <div className="p-4 rounded-xl bg-surface-subtle border border-border-neutral space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-muted-text uppercase tracking-wider">Candidate</span>
              <span className="text-sm font-bold text-on-surface">{allocation.candidate_name}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-muted-text uppercase tracking-wider">Project</span>
              <span className="text-sm font-semibold text-brand-dark">{allocation.project_name}</span>
            </div>
            <div className="flex items-center justify-between text-xs text-muted-text">
              <span className="flex items-center gap-1 font-medium">
                <Calendar className="w-3.5 h-3.5" />
                {allocation.work_date} ({allocation.work_time})
              </span>
              <span className="flex items-center gap-1 font-medium">
                <MapPin className="w-3.5 h-3.5" />
                {allocation.location || 'Coimbatore'}
              </span>
            </div>
            <div className="pt-2 border-t border-border-neutral/60 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-muted-text">Current State:</span>
                <StatusBadge status={allocation.work_status} />
              </div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-muted-text">Attendance:</span>
                <StatusBadge status={allocation.attendance_status} />
              </div>
            </div>
          </div>

          {/* Action-Specific Inputs */}
          {actionType === 'START_WORK' && (
            <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 space-y-2">
              <div className="flex items-center gap-2 font-bold text-emerald-950">
                <UserCheck className="w-4 h-4 text-emerald-600" />
                <span>Work Commencement Confirmation</span>
              </div>
              <p className="leading-relaxed">
                Starting work will mark candidate <strong>{allocation.candidate_name}</strong> as{' '}
                <span className="font-bold text-emerald-800">WORKING</span> and record attendance as{' '}
                <span className="font-bold text-emerald-800">PRESENT</span> with authoritative server UTC timestamp.
              </p>
            </div>
          )}

          {actionType === 'RECORD_ATTENDANCE' && (
            <div className="space-y-3">
              <label className="block text-xs font-extrabold uppercase tracking-wider text-on-surface">
                Select Attendance Status <span className="text-rose-500">*</span>
              </label>
              <div className="grid grid-cols-3 gap-2.5">
                {[
                  { value: 'PRESENT', label: 'Present', icon: UserCheck, color: 'text-emerald-600 border-emerald-300 bg-emerald-50' },
                  { value: 'ABSENT', label: 'Absent', icon: UserX, color: 'text-rose-600 border-rose-300 bg-rose-50' },
                  { value: 'PENDING', label: 'Pending', icon: Clock, color: 'text-amber-600 border-amber-300 bg-amber-50' },
                ].map((item) => {
                  const Icon = item.icon;
                  const isSelected = attendanceStatus === item.value;
                  return (
                    <button
                      key={item.value}
                      type="button"
                      onClick={() => setAttendanceStatus(item.value)}
                      className={`flex flex-col items-center justify-center p-3 rounded-xl border-2 transition-all font-bold text-xs ${
                        isSelected
                          ? `${item.color} shadow-xs font-extrabold ring-2 ring-brand-forest/20`
                          : 'bg-white border-border-neutral text-muted-text hover:bg-surface-subtle'
                      }`}
                    >
                      <Icon className="w-5 h-5 mb-1" />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </div>
              {attendanceStatus === 'ABSENT' && (
                <p className="text-[11px] text-amber-700 bg-amber-50 p-2.5 rounded-lg border border-amber-200">
                  Note: Marking a candidate <strong>ABSENT</strong> does not automatically mark them completed.
                </p>
              )}
            </div>
          )}

          {actionType === 'COMPLETE_WORK' && (
            <div className="space-y-3">
              <div className="p-3.5 rounded-xl bg-teal-50 border border-teal-200 text-xs text-teal-900 space-y-1">
                <div className="flex items-center gap-2 font-bold text-teal-950">
                  <CheckCircle className="w-4 h-4 text-teal-600" />
                  <span>Work Completion Confirmation</span>
                </div>
                <p className="leading-relaxed">
                  Marking work completed will finalize the engagement for <strong>{allocation.candidate_name}</strong> and set work status to{' '}
                  <span className="font-bold text-teal-800">COMPLETED</span> with authoritative server timestamp.
                </p>
              </div>

              <div>
                <label className="block text-xs font-bold text-on-surface uppercase tracking-wider mb-1.5">
                  Completion / Performance Notes <span className="text-muted-text font-normal">(Optional)</span>
                </label>
                <textarea
                  rows={3}
                  value={completionNotes}
                  onChange={(e) => setCompletionNotes(e.target.value)}
                  placeholder="e.g. Training completed successfully with high student engagement."
                  className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-border-neutral bg-white focus:outline-none focus:ring-2 focus:ring-brand-forest/30 focus:border-brand-forest"
                  maxLength={1000}
                />
              </div>
            </div>
          )}

          {actionType !== 'COMPLETE_WORK' && (
            <div>
              <label className="block text-xs font-bold text-on-surface uppercase tracking-wider mb-1.5">
                Administrative Notes <span className="text-muted-text font-normal">(Optional)</span>
              </label>
              <textarea
                rows={2}
                value={adminNotes}
                onChange={(e) => setAdminNotes(e.target.value)}
                placeholder="Optional notes for audit logs..."
                className="w-full px-3.5 py-2 text-xs rounded-xl border border-border-neutral bg-white focus:outline-none focus:ring-2 focus:ring-brand-forest/30 focus:border-brand-forest"
                maxLength={1000}
              />
            </div>
          )}

          {errorMessage && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-start gap-2">
              <AlertCircle className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
              <span>{errorMessage}</span>
            </div>
          )}

          {/* Footer Buttons */}
          <div className="pt-3 border-t border-border-neutral flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="px-4 py-2 rounded-xl text-xs font-bold text-muted-text hover:text-on-surface hover:bg-surface-subtle border border-border-neutral transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-5 py-2 rounded-xl text-xs font-bold text-white bg-brand-forest hover:bg-brand-dark transition-all shadow-sm disabled:opacity-50 flex items-center gap-1.5"
            >
              {isSubmitting ? (
                <>
                  <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  <span>Processing...</span>
                </>
              ) : (
                <>
                  {actionType === 'START_WORK' && <Play className="w-3.5 h-3.5" />}
                  {actionType === 'RECORD_ATTENDANCE' && <Clock className="w-3.5 h-3.5" />}
                  {actionType === 'COMPLETE_WORK' && <CheckCircle className="w-3.5 h-3.5" />}
                  <span>
                    {actionType === 'START_WORK' && 'Confirm & Start Work'}
                    {actionType === 'RECORD_ATTENDANCE' && 'Save Attendance'}
                    {actionType === 'COMPLETE_WORK' && 'Confirm Completion'}
                  </span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
