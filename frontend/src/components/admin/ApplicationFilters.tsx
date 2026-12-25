import React from 'react';
import { Search, RotateCcw, Filter } from 'lucide-react';

interface ApplicationFiltersProps {
  search: string;
  onSearchChange: (val: string) => void;
  status: string;
  onStatusChange: (val: string) => void;
  profileType: string;
  onProfileTypeChange: (val: string) => void;
  onReset: () => void;
  totalCount: number;
}

export const ApplicationFilters: React.FC<ApplicationFiltersProps> = ({
  search,
  onSearchChange,
  status,
  onStatusChange,
  profileType,
  onProfileTypeChange,
  onReset,
  totalCount,
}) => {
  const hasActiveFilters = search || status !== 'all' || profileType !== 'all';

  return (
    <div className="bg-white border border-border-neutral rounded-xl p-5 mb-6 shadow-subtle">
      <div className="flex flex-col md:flex-row gap-3.5 items-stretch md:items-center justify-between">
        {/* Search Field with Aadhira input styles */}
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-muted-text absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search by candidate name, email, phone, reference ID, or college..."
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 text-sm rounded-lg border border-border-neutral bg-surface-subtle text-on-surface placeholder:text-muted-text/70 focus:outline-none focus:bg-white focus:border-brand-forest focus:ring-1 focus:ring-brand-forest transition-all"
          />
        </div>

        {/* Filter Dropdowns */}
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center space-x-1.5 text-xs text-muted-text font-semibold uppercase tracking-wider">
            <Filter className="w-3.5 h-3.5 text-brand-forest" />
            <span className="hidden sm:inline">Filters:</span>
          </div>

          <select
            value={status}
            onChange={(e) => onStatusChange(e.target.value)}
            className="px-3.5 py-2 text-xs sm:text-sm rounded-lg border border-border-neutral bg-surface-subtle text-on-surface font-medium focus:outline-none focus:border-brand-forest focus:ring-1 focus:ring-brand-forest transition-all"
          >
            <option value="all">All Statuses</option>
            <option value="NEW">New</option>
            <option value="UNDER_REVIEW">Under Review</option>
            <option value="SHORTLISTED">Shortlisted</option>
            <option value="ACCEPTED">Accepted</option>
            <option value="REJECTED">Rejected</option>
          </select>

          <select
            value={profileType}
            onChange={(e) => onProfileTypeChange(e.target.value)}
            className="px-3.5 py-2 text-xs sm:text-sm rounded-lg border border-border-neutral bg-surface-subtle text-on-surface font-medium focus:outline-none focus:border-brand-forest focus:ring-1 focus:ring-brand-forest transition-all"
          >
            <option value="all">All Profiles</option>
            <option value="trainer">Trainers</option>
            <option value="faculty">Faculty</option>
            <option value="professional">Working Professionals</option>
            <option value="freelancer">Freelancers</option>
            <option value="available_for_job">Available for Job</option>
          </select>

          {hasActiveFilters && (
            <button
              onClick={onReset}
              className="flex items-center space-x-1.5 px-3 py-2 text-xs font-semibold text-muted-text hover:text-brand-dark bg-surface-subtle hover:bg-surface-card border border-border-neutral rounded-lg transition-colors"
              title="Reset all filters"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset</span>
            </button>
          )}
        </div>
      </div>

      <div className="mt-3 pt-3 border-t border-border-subtle flex items-center justify-between text-xs text-muted-text font-medium">
        <span>
          Showing filtered results ({totalCount} total application{totalCount === 1 ? '' : 's'})
        </span>
        <span className="hidden sm:inline text-[11px] text-brand-forest font-semibold uppercase tracking-wider">
          Intake Pipeline
        </span>
      </div>
    </div>
  );
};
