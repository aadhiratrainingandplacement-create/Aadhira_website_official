import React from 'react';

interface StatusBadgeProps {
  status: string;
  type?: 'application' | 'interview' | 'availability' | 'work';
  className?: string;
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({ status, className = '' }) => {
  const norm = (status || '').toUpperCase().trim();

  let styles = 'bg-surface-subtle text-muted-text border-border-neutral';
  let dotColor = 'bg-muted-text';
  let label = norm || 'None';

  // Specific mapping by status value
  switch (norm) {
    // Application Statuses
    case 'NEW':
      styles = 'bg-surface-leaf text-brand-forest border-brand-leaf/30 font-semibold';
      dotColor = 'bg-brand-leaf';
      label = 'New';
      break;
    case 'UNDER_REVIEW':
      styles = 'bg-amber-50 text-amber-800 border-amber-200/80 font-semibold';
      dotColor = 'bg-amber-500';
      label = 'Under Review';
      break;
    case 'SHORTLISTED':
      styles = 'bg-[#EBF3E7] text-brand-dark border-brand-leaf/40 font-bold';
      dotColor = 'bg-brand-dark';
      label = 'Shortlisted';
      break;
    case 'ACCEPTED':
      styles = 'bg-emerald-50 text-emerald-800 border-emerald-200 font-bold';
      dotColor = 'bg-emerald-600';
      label = 'Accepted';
      break;
    case 'REJECTED':
      styles = 'bg-rose-50 text-rose-800 border-rose-200/80 font-medium';
      dotColor = 'bg-rose-500';
      label = 'Rejected';
      break;

    // Interview Statuses
    case 'NOT_INVITED':
      styles = 'bg-gray-100 text-gray-600 border-gray-200';
      dotColor = 'bg-gray-400';
      label = 'Not Invited';
      break;
    case 'INVITED':
      styles = 'bg-sky-50 text-sky-800 border-sky-200 font-semibold';
      dotColor = 'bg-sky-500';
      label = 'Invited';
      break;
    case 'ATTENDED':
      styles = 'bg-indigo-50 text-indigo-800 border-indigo-200 font-semibold';
      dotColor = 'bg-indigo-500';
      label = 'Attended';
      break;
    case 'NO_SHOW':
      styles = 'bg-red-50 text-red-800 border-red-200 font-medium';
      dotColor = 'bg-red-500';
      label = 'No Show';
      break;
    case 'EVALUATED':
      styles = 'bg-teal-50 text-teal-800 border-teal-200 font-bold';
      dotColor = 'bg-teal-600';
      label = 'Evaluated';
      break;

    // Availability Statuses
    case 'PENDING':
      styles = 'bg-amber-50 text-amber-700 border-amber-200';
      dotColor = 'bg-amber-400';
      label = 'Pending';
      break;
    case 'AVAILABLE':
      styles = 'bg-emerald-50 text-emerald-800 border-emerald-200 font-bold';
      dotColor = 'bg-emerald-600';
      label = 'Available';
      break;
    case 'NOT_AVAILABLE':
      styles = 'bg-rose-50 text-rose-800 border-rose-200 font-medium';
      dotColor = 'bg-rose-500';
      label = 'Not Available';
      break;
    case 'NO_RESPONSE':
      styles = 'bg-slate-100 text-slate-700 border-slate-200';
      dotColor = 'bg-slate-400';
      label = 'No Response';
      break;

    // Invitation Lifecycle Statuses
    case 'CREATED':
      styles = 'bg-sky-50 text-sky-800 border-sky-200 font-semibold';
      dotColor = 'bg-sky-500';
      label = 'Created';
      break;
    case 'SENT':
      styles = 'bg-blue-50 text-blue-800 border-blue-200 font-semibold';
      dotColor = 'bg-blue-500';
      label = 'Sent';
      break;
    case 'RESPONDED':
      styles = 'bg-emerald-50 text-emerald-800 border-emerald-200 font-bold';
      dotColor = 'bg-emerald-600';
      label = 'Responded';
      break;
    case 'EXPIRED':
      styles = 'bg-gray-100 text-gray-700 border-gray-300 font-medium';
      dotColor = 'bg-gray-500';
      label = 'Expired';
      break;

    // Work & Execution Lifecycle Statuses
    case 'NOT_ASSIGNED':
      styles = 'bg-gray-100 text-gray-600 border-gray-200';
      dotColor = 'bg-gray-400';
      label = 'Not Assigned';
      break;
    case 'SELECTED':
      styles = 'bg-blue-50 text-blue-900 border-blue-200 font-bold';
      dotColor = 'bg-blue-600';
      label = 'Selected';
      break;
    case 'WORKING':
      styles = 'bg-emerald-50 text-emerald-900 border-emerald-300 font-extrabold';
      dotColor = 'bg-emerald-600';
      label = 'Working';
      break;
    case 'COMPLETED':
      styles = 'bg-teal-50 text-teal-900 border-teal-300 font-bold';
      dotColor = 'bg-teal-600';
      label = 'Completed';
      break;

    // Attendance Statuses
    case 'PRESENT':
      styles = 'bg-emerald-50 text-emerald-800 border-emerald-300 font-bold';
      dotColor = 'bg-emerald-600';
      label = 'Present';
      break;
    case 'ABSENT':
      styles = 'bg-rose-50 text-rose-800 border-rose-300 font-bold';
      dotColor = 'bg-rose-600';
      label = 'Absent';
      break;

    default:
      styles = 'bg-surface-subtle text-muted-text border-border-neutral';
      dotColor = 'bg-muted-text';
      label = status;
  }

  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] border ${styles} ${className}`}
    >
      <span className={`w-1.5 h-1.5 rounded-full mr-1.5 ${dotColor}`} />
      {label}
    </span>
  );
};
