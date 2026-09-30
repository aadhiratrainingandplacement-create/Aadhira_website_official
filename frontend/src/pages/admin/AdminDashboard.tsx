import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  FileText,
  Clock,
  CheckCircle2,
  Eye,
  GraduationCap,
  Briefcase,
  Building,
  UserCheck,
  ArrowRight,
  RefreshCw,
  Search,
  XCircle,
  Video,
  Award,
  Sparkles,
  CalendarCheck,
  TrendingUp,
} from 'lucide-react';
import { StatCard } from '../../components/admin/StatCard';
import { StatusBadge } from '../../components/admin/StatusBadge';
import { ApplicationDetailsModal } from '../../components/admin/ApplicationDetailsModal';
import { Button } from '../../components/Button';
import {
  adminApi,
  type DashboardStats,
} from '../../services/adminApi';

export const AdminDashboard: React.FC = () => {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedAppId, setSelectedAppId] = useState<number | null>(null);

  const fetchStats = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await adminApi.getDashboardStats();
      setStats(data);
    } catch (err: unknown) {
      if (err instanceof Error) {
        setError(err.message);
      } else {
        setError('Failed to load dashboard metrics.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchStats();
  }, []);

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

  return (
    <div className="space-y-8">
      {/* Top Banner with Public Site Visual Accent */}
      <div className="bg-white border border-border-neutral p-6 sm:p-8 rounded-2xl shadow-subtle flex flex-col sm:flex-row sm:items-center justify-between gap-6 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 bg-surface-leaf rounded-full blur-3xl pointer-events-none" />
        
        <div className="relative z-10">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-surface-leaf border border-border-neutral mb-3">
            <span className="w-2 h-2 rounded-full bg-brand-leaf" />
            <span className="text-[11px] font-bold tracking-widest text-brand-forest uppercase">
              OPERATIONAL PORTAL
            </span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-display font-extrabold text-on-surface tracking-tight">
            Pipeline &amp; Operational Overview
          </h2>
          <p className="text-sm text-muted-text mt-1.5 max-w-2xl leading-relaxed">
            Monitor applicant intake, track candidate availability, AI interview stages, ranking evaluations, and active trainer allocations.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 relative z-10 flex-shrink-0">
          <button
            onClick={fetchStats}
            disabled={isLoading}
            className="inline-flex items-center space-x-1.5 px-4 py-2.5 text-xs font-semibold rounded-lg border border-border-neutral bg-white hover:bg-surface-subtle text-on-surface shadow-subtle transition-all disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 text-brand-forest ${isLoading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
          <Button
            to="/admin/applications"
            variant="primary"
            size="md"
            rightIcon={<ArrowRight className="w-4 h-4" />}
          >
            All Applications
          </Button>
        </div>
      </div>

      {error && (
        <div className="p-4 bg-rose-50 border border-rose-200 text-rose-800 rounded-xl text-sm">
          {error}
        </div>
      )}

      {/* Primary Lifecycle Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Total Applications"
          value={stats?.total_applications ?? 0}
          subtitle="All submitted profiles"
          icon={FileText}
          className="border-l-4 border-l-brand-forest"
        />
        <StatCard
          title="Ranked Candidates"
          value={stats?.ranked_count ?? 0}
          subtitle="Evaluated &amp; ready for selection"
          icon={Award}
          className="border-l-4 border-l-brand-leaf"
        />
        <StatCard
          title="Working Trainers"
          value={stats?.working_count ?? 0}
          subtitle="Currently active on projects"
          icon={TrendingUp}
          className="border-l-4 border-l-emerald-600"
        />
        <StatCard
          title="Selected for Projects"
          value={stats?.selected_count ?? 0}
          subtitle="Approved for upcoming batches"
          icon={CheckCircle2}
          className="border-l-4 border-l-blue-600"
        />
      </div>

      {/* Section 1: Workflow Lifecycle Pillars */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Pillar A: AI Interview Pipeline */}
        <div className="bg-white border border-border-neutral rounded-2xl p-6 shadow-subtle flex flex-col justify-between">
          <div>
            <div className="flex items-center space-x-2.5 pb-4 border-b border-border-subtle mb-4">
              <div className="p-2 rounded-lg bg-surface-leaf text-brand-forest">
                <Video className="w-4 h-4" />
              </div>
              <div>
                <h3 className="font-display font-bold text-base text-on-surface">
                  AI Interview Pipeline
                </h3>
                <p className="text-xs text-muted-text">Candidate interview lifecycle</p>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div className="p-3 bg-surface-subtle/80 rounded-xl text-center border border-border-neutral/60">
                <span className="text-[10px] uppercase font-bold text-muted-text tracking-wider block mb-1">
                  Invited
                </span>
                <span className="text-xl font-display font-extrabold text-brand-forest">
                  {stats?.interview_invited ?? 0}
                </span>
              </div>
              <div className="p-3 bg-surface-subtle/80 rounded-xl text-center border border-border-neutral/60">
                <span className="text-[10px] uppercase font-bold text-muted-text tracking-wider block mb-1">
                  Attended
                </span>
                <span className="text-xl font-display font-extrabold text-on-surface">
                  {stats?.interview_attended ?? 0}
                </span>
              </div>
              <div className="p-3 bg-surface-subtle/80 rounded-xl text-center border border-border-neutral/60">
                <span className="text-[10px] uppercase font-bold text-muted-text tracking-wider block mb-1">
                  Evaluated
                </span>
                <span className="text-xl font-display font-extrabold text-brand-dark">
                  {stats?.interview_evaluated ?? 0}
                </span>
              </div>
            </div>
          </div>
          <div className="mt-4 pt-3 border-t border-border-subtle flex items-center justify-between text-xs text-muted-text">
            <span>Deterministic 100-pt rubric</span>
            <span className="font-semibold text-brand-forest flex items-center">
              <Sparkles className="w-3.5 h-3.5 mr-1 text-brand-leaf" /> Gemini / Whisper STT
            </span>
          </div>
        </div>

        {/* Pillar B: Work Availability Responses */}
        <div className="bg-white border border-border-neutral rounded-2xl p-6 shadow-subtle flex flex-col justify-between">
          <div>
            <div className="flex items-center space-x-2.5 pb-4 border-b border-border-subtle mb-4">
              <div className="p-2 rounded-lg bg-emerald-50 text-emerald-700">
                <CalendarCheck className="w-4 h-4" />
              </div>
              <div>
                <h3 className="font-display font-bold text-base text-on-surface">
                  Availability Tracking
                </h3>
                <p className="text-xs text-muted-text">Candidate schedule confirmation</p>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div className="p-3 bg-emerald-50/70 rounded-xl text-center border border-emerald-100">
                <span className="text-[10px] uppercase font-bold text-emerald-800 tracking-wider block mb-1">
                  Available
                </span>
                <span className="text-xl font-display font-extrabold text-emerald-700">
                  {stats?.available_count ?? 0}
                </span>
              </div>
              <div className="p-3 bg-rose-50/70 rounded-xl text-center border border-rose-100">
                <span className="text-[10px] uppercase font-bold text-rose-800 tracking-wider block mb-1">
                  Not Available
                </span>
                <span className="text-xl font-display font-extrabold text-rose-700">
                  {stats?.not_available_count ?? 0}
                </span>
              </div>
              <div className="p-3 bg-amber-50/70 rounded-xl text-center border border-amber-100">
                <span className="text-[10px] uppercase font-bold text-amber-800 tracking-wider block mb-1">
                  No Response
                </span>
                <span className="text-xl font-display font-extrabold text-amber-700">
                  {stats?.no_response_count ?? 0}
                </span>
              </div>
            </div>
          </div>
          <div className="mt-4 pt-3 border-t border-border-subtle flex items-center justify-between text-xs text-muted-text">
            <span>Secure expiring tokens</span>
            <span className="font-semibold text-on-surface">One-click RSVP</span>
          </div>
        </div>

        {/* Pillar C: Work & Project Tracking */}
        <div className="bg-white border border-border-neutral rounded-2xl p-6 shadow-subtle flex flex-col justify-between">
          <div>
            <div className="flex items-center space-x-2.5 pb-4 border-b border-border-subtle mb-4">
              <div className="p-2 rounded-lg bg-blue-50 text-blue-700">
                <Briefcase className="w-4 h-4" />
              </div>
              <div>
                <h3 className="font-display font-bold text-base text-on-surface">
                  Project Allocations
                </h3>
                <p className="text-xs text-muted-text">Trainer assignments &amp; states</p>
              </div>
            </div>

            <div className="grid grid-cols-4 gap-2">
              <div className="p-2.5 bg-blue-50/70 rounded-xl text-center border border-blue-100">
                <span className="text-[9px] uppercase font-bold text-blue-800 tracking-wider block mb-1">
                  Selected
                </span>
                <span className="text-lg font-display font-extrabold text-blue-700">
                  {stats?.selected_count ?? 0}
                </span>
              </div>
              <div className="p-2.5 bg-emerald-50/70 rounded-xl text-center border border-emerald-100">
                <span className="text-[9px] uppercase font-bold text-emerald-800 tracking-wider block mb-1">
                  Working
                </span>
                <span className="text-lg font-display font-extrabold text-emerald-700">
                  {stats?.working_count ?? 0}
                </span>
              </div>
              <div className="p-2.5 bg-purple-50/70 rounded-xl text-center border border-purple-100">
                <span className="text-[9px] uppercase font-bold text-purple-800 tracking-wider block mb-1">
                  Completed
                </span>
                <span className="text-lg font-display font-extrabold text-purple-700">
                  {stats?.completed_count ?? 0}
                </span>
              </div>
              <div className="p-2.5 bg-gray-50 rounded-xl text-center border border-gray-200">
                <span className="text-[9px] uppercase font-bold text-gray-700 tracking-wider block mb-1">
                  Rejected
                </span>
                <span className="text-lg font-display font-extrabold text-gray-700">
                  {stats?.rejected_work_count ?? 0}
                </span>
              </div>
            </div>
          </div>
          <div className="mt-4 pt-3 border-t border-border-subtle flex items-center justify-between text-xs text-muted-text">
            <span>Stateful lifecycle</span>
            <Link
              to="/admin/work-management"
              className="font-semibold text-brand-forest hover:text-brand-dark flex items-center gap-1 transition-colors"
            >
              <span>Manage Work</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </div>

      {/* Section 2: Application Triage Statuses */}
      <div className="bg-white border border-border-neutral rounded-2xl p-6 sm:p-7 shadow-subtle">
        <div className="flex items-center justify-between border-b border-border-subtle pb-4 mb-5">
          <div>
            <h3 className="font-display font-bold text-lg text-on-surface">
              Application Intake Status
            </h3>
            <p className="text-xs text-muted-text mt-0.5">
              Review progression of raw applicant submissions
            </p>
          </div>
          <Button
            to="/admin/applications"
            variant="ghost"
            size="sm"
            className="text-brand-forest font-bold"
          >
            Manage Pipeline →
          </Button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5">
          <div className="p-4 rounded-xl border border-border-neutral bg-surface-leaf/50 hover:bg-surface-leaf transition-all">
            <span className="text-xs font-bold text-brand-forest flex items-center mb-1">
              <Clock className="w-3.5 h-3.5 mr-1" /> New
            </span>
            <div className="font-display font-extrabold text-2xl text-on-surface">
              {stats?.new_applications ?? 0}
            </div>
            <p className="text-[11px] text-muted-text mt-0.5">Awaiting initial review</p>
          </div>

          <div className="p-4 rounded-xl border border-amber-200/80 bg-amber-50/50 hover:bg-amber-50 transition-all">
            <span className="text-xs font-bold text-amber-800 flex items-center mb-1">
              <Search className="w-3.5 h-3.5 mr-1" /> Under Review
            </span>
            <div className="font-display font-extrabold text-2xl text-amber-900">
              {stats?.under_review_applications ?? 0}
            </div>
            <p className="text-[11px] text-amber-700/80 mt-0.5">Under evaluation</p>
          </div>

          <div className="p-4 rounded-xl border border-brand-leaf/40 bg-[#EBF3E7]/60 hover:bg-[#EBF3E7] transition-all">
            <span className="text-xs font-bold text-brand-dark flex items-center mb-1">
              <UserCheck className="w-3.5 h-3.5 mr-1" /> Shortlisted
            </span>
            <div className="font-display font-extrabold text-2xl text-brand-dark">
              {stats?.shortlisted_applications ?? 0}
            </div>
            <p className="text-[11px] text-muted-text mt-0.5">Qualified for invite</p>
          </div>

          <div className="p-4 rounded-xl border border-emerald-200 bg-emerald-50/50 hover:bg-emerald-50 transition-all">
            <span className="text-xs font-bold text-emerald-800 flex items-center mb-1">
              <CheckCircle2 className="w-3.5 h-3.5 mr-1" /> Accepted
            </span>
            <div className="font-display font-extrabold text-2xl text-emerald-900">
              {stats?.accepted_applications ?? 0}
            </div>
            <p className="text-[11px] text-emerald-700/80 mt-0.5">Enrolled candidates</p>
          </div>

          <div className="p-4 rounded-xl border border-rose-200/80 bg-rose-50/50 hover:bg-rose-50 transition-all">
            <span className="text-xs font-bold text-rose-800 flex items-center mb-1">
              <XCircle className="w-3.5 h-3.5 mr-1" /> Rejected
            </span>
            <div className="font-display font-extrabold text-2xl text-rose-900">
              {stats?.rejected_applications ?? 0}
            </div>
            <p className="text-[11px] text-rose-700/80 mt-0.5">Declined profiles</p>
          </div>
        </div>
      </div>

      {/* Section 3: Profile Distribution & Recent Submissions */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Profile Breakdown */}
        <div className="lg:col-span-4 bg-white border border-border-neutral rounded-2xl p-6 sm:p-7 shadow-subtle">
          <div className="border-b border-border-subtle pb-4 mb-5">
            <h3 className="font-display font-bold text-lg text-on-surface">
              Intake Breakdown
            </h3>
            <p className="text-xs text-muted-text mt-0.5">
              Distribution across candidate profiles
            </p>
          </div>

          <div className="space-y-3">
            {[
              {
                label: 'Students & Graduates',
                key: 'student',
                icon: GraduationCap,
              },
              {
                label: 'Trainers & Faculty',
                key: 'trainer',
                icon: Briefcase,
              },
              {
                label: 'Colleges & Institutions',
                key: 'institution',
                icon: Building,
              },
              {
                label: 'Working Professionals',
                key: 'professional',
                icon: UserCheck,
              },
            ].map((cat) => {
              const count = stats?.profile_counts[cat.key] || 0;
              const Icon = cat.icon;
              const pct = stats?.total_applications ? Math.round((count / stats.total_applications) * 100) : 0;
              return (
                <div
                  key={cat.key}
                  className="p-3.5 rounded-xl border border-border-neutral bg-surface-subtle/70 hover:bg-surface-subtle transition-colors flex items-center justify-between"
                >
                  <div className="flex items-center space-x-3">
                    <div className="p-2 rounded-lg bg-white border border-border-neutral text-brand-forest shadow-subtle">
                      <Icon className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="text-xs font-bold text-on-surface">
                        {cat.label}
                      </p>
                      <p className="text-[11px] text-muted-text">{pct}% of submissions</p>
                    </div>
                  </div>
                  <span className="font-display font-extrabold text-base text-on-surface">
                    {count}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Recent Applications Feed */}
        <div className="lg:col-span-8 bg-white border border-border-neutral rounded-2xl p-6 sm:p-7 shadow-subtle flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between border-b border-border-subtle pb-4 mb-5">
              <div>
                <h3 className="font-display font-bold text-lg text-on-surface">
                  Recent Submissions
                </h3>
                <p className="text-xs text-muted-text mt-0.5">
                  Latest candidate and institutional submissions
                </p>
              </div>
              <Button
                to="/admin/applications"
                variant="ghost"
                size="sm"
                className="text-brand-forest font-bold"
              >
                View full pipeline →
              </Button>
            </div>

            {isLoading ? (
              <div className="py-16 text-center text-muted-text text-sm font-medium">
                Loading latest applications...
              </div>
            ) : !stats?.recent_applications || stats.recent_applications.length === 0 ? (
              <div className="py-16 text-center text-muted-text text-sm font-medium">
                No applications submitted yet.
              </div>
            ) : (
              <div className="divide-y divide-border-subtle">
                {stats.recent_applications.map((app) => (
                  <div
                    key={app.id}
                    onClick={() => setSelectedAppId(app.id)}
                    className="py-3.5 flex items-center justify-between hover:bg-surface-subtle/80 px-3 rounded-lg transition-colors cursor-pointer group"
                  >
                    <div className="min-w-0 pr-4">
                      <div className="flex items-center space-x-2">
                        <span className="font-bold text-sm text-on-surface group-hover:text-brand-forest transition-colors truncate">
                          {app.name}
                        </span>
                        <span className="text-xs font-mono font-semibold text-brand-forest">
                          ({app.reference_id})
                        </span>
                      </div>
                      <p className="text-xs text-muted-text truncate mt-0.5">
                        {app.interested_area} • <span className="capitalize font-medium">{app.profile_type}</span>
                        {app.city ? ` • ${app.city}` : ''}
                      </p>
                    </div>

                    <div className="flex items-center space-x-3.5 flex-shrink-0">
                      <StatusBadge status={app.status} />
                      <span className="text-xs text-muted-text hidden sm:inline">
                        {formatDate(app.created_at)}
                      </span>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedAppId(app.id);
                        }}
                        className="p-1.5 rounded-lg text-muted-text group-hover:text-brand-forest group-hover:bg-white border border-transparent group-hover:border-border-neutral transition-all"
                        title="Inspect Candidate"
                      >
                        <Eye className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Quick Inspection Modal */}
      {selectedAppId && (
        <ApplicationDetailsModal
          applicationId={selectedAppId}
          onClose={() => setSelectedAppId(null)}
          onApplicationUpdated={() => fetchStats()}
        />
      )}
    </div>
  );
};
