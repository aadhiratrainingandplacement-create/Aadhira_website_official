import React from 'react';
import { FileText, Eye, ChevronLeft, ChevronRight, Download, Award, Send } from 'lucide-react';
import { StatusBadge } from './StatusBadge';
import { adminApi, type ApplicationListItem } from '../../services/adminApi';

interface ApplicationTableProps {
  applications: ApplicationListItem[];
  isLoading: boolean;
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
  onPageChange: (newPage: number) => void;
  onSelectApplication: (app: ApplicationListItem) => void;
  onSelectForOpportunity?: (app: ApplicationListItem) => void;
}

export const ApplicationTable: React.FC<ApplicationTableProps> = ({
  applications,
  isLoading,
  page,
  total,
  totalPages,
  onPageChange,
  onSelectApplication,
  onSelectForOpportunity,
}) => {
  const handleDownload = async (e: React.MouseEvent, app: ApplicationListItem) => {
    e.stopPropagation();
    try {
      await adminApi.downloadResume(app.id, app.resume_filename || `resume-${app.reference_id}.pdf`);
    } catch {
      alert('Could not download resume.');
    }
  };

  const formatDate = (isoString: string) => {
    try {
      const d = new Date(isoString);
      return d.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      });
    } catch {
      return isoString;
    }
  };

  const formatProfileBadge = (profile: string) => {
    const p = profile.toLowerCase();
    let bg = 'bg-surface-subtle text-muted-text border-border-neutral';
    if (p === 'student') bg = 'bg-surface-leaf text-brand-forest border-brand-leaf/30';
    else if (p === 'trainer') bg = 'bg-sky-50 text-sky-800 border-sky-200';
    else if (p === 'institution') bg = 'bg-amber-50 text-amber-800 border-amber-200';
    else if (p === 'professional') bg = 'bg-purple-50 text-purple-800 border-purple-200';

    return (
      <span className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider border ${bg}`}>
        {profile}
      </span>
    );
  };

  if (isLoading) {
    return (
      <div className="bg-white border border-border-neutral rounded-xl p-16 text-center shadow-subtle">
        <div className="inline-block w-8 h-8 border-3 border-brand-forest border-t-transparent rounded-full animate-spin mb-3" />
        <p className="text-muted-text text-sm font-medium">Loading applications from database...</p>
      </div>
    );
  }

  if (applications.length === 0) {
    return (
      <div className="bg-white border border-border-neutral rounded-xl p-16 text-center shadow-subtle">
        <div className="w-14 h-14 rounded-full bg-surface-leaf border border-border-neutral flex items-center justify-center mx-auto mb-3 text-brand-forest">
          <FileText className="w-7 h-7" />
        </div>
        <h3 className="text-base font-display font-bold text-on-surface">
          No applications found
        </h3>
        <p className="text-muted-text text-sm mt-1 max-w-sm mx-auto leading-relaxed">
          No records matched your search or filter criteria. Try adjusting the filters above.
        </p>
      </div>
    );
  }

  return (
    <div className="bg-white border border-border-neutral rounded-xl overflow-hidden shadow-subtle">
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-surface-subtle border-b border-border-neutral text-[11px] font-bold uppercase tracking-wider text-muted-text">
              <th className="py-3.5 px-4">Ref ID</th>
              <th className="py-3.5 px-4">Applicant</th>
              <th className="py-3.5 px-4">Profile</th>
              <th className="py-3.5 px-4">Interest</th>
              <th className="py-3.5 px-4">App Status</th>
              <th className="py-3.5 px-4">Lifecycle State</th>
              <th className="py-3.5 px-4">Resume</th>
              <th className="py-3.5 px-4">Date</th>
              <th className="py-3.5 px-4 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border-subtle text-sm">
            {applications.map((app) => (
              <tr
                key={app.id}
                onClick={() => onSelectApplication(app)}
                className="hover:bg-surface-subtle/80 transition-colors cursor-pointer group"
              >
                <td className="py-3.5 px-4 font-mono text-xs font-bold text-brand-forest whitespace-nowrap">
                  {app.reference_id}
                </td>
                <td className="py-3.5 px-4">
                  <div className="font-bold text-on-surface group-hover:text-brand-forest transition-colors">
                    {app.name}
                  </div>
                  <div className="text-xs text-muted-text flex flex-wrap gap-x-2 mt-0.5">
                    <span>{app.email}</span>
                    <span>•</span>
                    <span>{app.phone}</span>
                  </div>
                </td>
                <td className="py-3.5 px-4 whitespace-nowrap">
                  {formatProfileBadge(app.profile_type)}
                </td>
                <td className="py-3.5 px-4 text-xs text-on-surface-variant max-w-[150px] truncate" title={app.interested_area}>
                  {app.interested_area}
                  {app.city ? <span className="block text-[11px] text-muted-text truncate">{app.city}</span> : null}
                </td>
                <td className="py-3.5 px-4 whitespace-nowrap">
                  <StatusBadge status={app.status} type="application" />
                </td>
                <td className="py-3.5 px-4 whitespace-nowrap">
                  <div className="flex flex-col gap-1 items-start">
                    {app.work_status && app.work_status !== 'NOT_ASSIGNED' ? (
                      <StatusBadge status={app.work_status} type="work" />
                    ) : app.interview_status && app.interview_status !== 'NOT_INVITED' ? (
                      <div className="flex items-center space-x-1.5">
                        <StatusBadge status={app.interview_status} type="interview" />
                        {app.latest_score !== undefined && app.latest_score !== null && (
                          <span className="inline-flex items-center text-[11px] font-bold text-brand-forest bg-surface-leaf px-1.5 py-0.5 rounded border border-brand-leaf/30">
                            <Award className="w-3 h-3 mr-0.5" />
                            {app.latest_score}/100
                          </span>
                        )}
                      </div>
                    ) : (
                      <span className="text-[11px] text-muted-text/70 italic">Standard Intake</span>
                    )}
                  </div>
                </td>
                <td className="py-3.5 px-4 whitespace-nowrap">
                  {app.has_resume ? (
                    <button
                      onClick={(e) => handleDownload(e, app)}
                      title={`Download: ${app.resume_filename || 'resume'}`}
                      className="inline-flex items-center space-x-1 px-2.5 py-1 rounded-md bg-surface-leaf text-brand-forest hover:bg-brand-forest hover:text-white border border-border-neutral transition-colors text-xs font-semibold"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span className="hidden xl:inline max-w-[80px] truncate">
                        {app.resume_filename || 'File'}
                      </span>
                    </button>
                  ) : (
                    <span className="text-muted-text/60 text-xs italic">None</span>
                  )}
                </td>
                <td className="py-3.5 px-4 text-xs text-muted-text whitespace-nowrap">
                  {formatDate(app.created_at)}
                </td>
                <td className="py-3.5 px-4 text-right whitespace-nowrap">
                  <div className="inline-flex items-center gap-1.5">
                    {onSelectForOpportunity && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelectForOpportunity(app);
                        }}
                        title="Select this candidate for a training or placement opportunity"
                        className="inline-flex items-center space-x-1 px-2.5 py-1.5 rounded-lg text-xs font-bold text-white bg-brand-forest hover:bg-brand-dark transition-colors shadow-subtle"
                      >
                        <Send className="w-3 h-3" />
                        <span>Select</span>
                      </button>
                    )}
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onSelectApplication(app);
                      }}
                      className="inline-flex items-center space-x-1 px-2.5 py-1.5 rounded-lg text-xs font-bold text-brand-forest bg-surface-leaf hover:bg-brand-forest hover:text-white border border-border-neutral transition-all shadow-subtle"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>Inspect</span>
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Pagination controls */}
      {totalPages > 1 && (
        <div className="p-4 border-t border-border-neutral bg-surface-subtle flex items-center justify-between">
          <p className="text-xs text-muted-text font-medium">
            Page {page} of {totalPages} ({total} applications)
          </p>
          <div className="flex items-center space-x-2">
            <button
              disabled={page <= 1}
              onClick={() => onPageChange(page - 1)}
              className="p-2 rounded-lg border border-border-neutral bg-white text-on-surface hover:bg-surface-subtle disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              disabled={page >= totalPages}
              onClick={() => onPageChange(page + 1)}
              className="p-2 rounded-lg border border-border-neutral bg-white text-on-surface hover:bg-surface-subtle disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
