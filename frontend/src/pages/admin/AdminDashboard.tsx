import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  FileText,
  Clock,
  CheckCircle2,
  Eye,
  GraduationCap,
  Briefcase,
  UserCheck,
  ArrowRight,
  RefreshCw,
  Search,
  XCircle,
  Award,
  Sparkles,
  CalendarCheck,
  Download,
  Bell,
  X,
  Trash2,
  FolderArchive,
  AlertTriangle,
} from 'lucide-react';
import { StatCard } from '../../components/admin/StatCard';
import { StatusBadge } from '../../components/admin/StatusBadge';
import { ApplicationDetailsModal } from '../../components/admin/ApplicationDetailsModal';
import { Button } from '../../components/Button';
import {
  adminApi,
  downloadDatabaseBackup,
  downloadFullBackupZip,
  previewOldRecords,
  deleteOldRecords,
  type DashboardStats,
  type OldRecordsPreview,
} from '../../services/adminApi';

const BACKUP_REMINDER_DAYS = 7;

export const AdminDashboard: React.FC = () => {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedAppId, setSelectedAppId] = useState<number | null>(null);
  const [isDownloadingBackup, setIsDownloadingBackup] = useState(false);
  const [isDownloadingZip, setIsDownloadingZip] = useState(false);
  const [backupNotice, setBackupNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [showBackupReminder, setShowBackupReminder] = useState(true);
  const [showCleanupModal, setShowCleanupModal] = useState(false);
  const [olderThanDays, setOlderThanDays] = useState(90);
  const [oldPreview, setOldPreview] = useState<OldRecordsPreview | null>(null);
  const [isLoadingPreview, setIsLoadingPreview] = useState(false);
  const [isDeletingOld, setIsDeletingOld] = useState(false);
  const [lastBackupAt, setLastBackupAt] = useState<string | null>(() => {
    try {
      return localStorage.getItem('aadhira_last_backup_at');
    } catch {
      return null;
    }
  });

  const isBackupDue = (() => {
    if (!lastBackupAt) return true;
    const elapsedMs = Date.now() - new Date(lastBackupAt).getTime();
    return elapsedMs > BACKUP_REMINDER_DAYS * 24 * 60 * 60 * 1000;
  })();

  const handleDownloadBackup = async () => {
    setIsDownloadingBackup(true);
    setBackupNotice(null);
    try {
      const { filename, downloadedAt } = await downloadDatabaseBackup();
      setLastBackupAt(downloadedAt);
      setBackupNotice({
        type: 'success',
        text: `Excel backup downloaded successfully (${filename}).`,
      });
    } catch (err: unknown) {
      setBackupNotice({
        type: 'error',
        text: err instanceof Error ? err.message : 'Failed to download Excel backup.',
      });
    } finally {
      setIsDownloadingBackup(false);
    }
  };

  const handleDownloadFullZip = async () => {
    setIsDownloadingZip(true);
    setBackupNotice(null);
    try {
      const { filename, downloadedAt } = await downloadFullBackupZip();
      setLastBackupAt(downloadedAt);
      setBackupNotice({
        type: 'success',
        text: `Full backup (Excel + resumes folder) downloaded (${filename}).`,
      });
    } catch (err: unknown) {
      setBackupNotice({
        type: 'error',
        text: err instanceof Error ? err.message : 'Failed to download full backup ZIP.',
      });
    } finally {
      setIsDownloadingZip(false);
    }
  };

  const loadOldPreview = async (days: number) => {
    setIsLoadingPreview(true);
    try {
      const preview = await previewOldRecords(days);
      setOldPreview(preview);
    } catch (err: unknown) {
      setBackupNotice({
        type: 'error',
        text: err instanceof Error ? err.message : 'Failed to check old records.',
      });
    } finally {
      setIsLoadingPreview(false);
    }
  };

  const openCleanupModal = () => {
    setShowCleanupModal(true);
    loadOldPreview(olderThanDays);
  };

  const handleDaysChange = (days: number) => {
    setOlderThanDays(days);
    loadOldPreview(days);
  };

  const handleConfirmDeleteOld = async () => {
    setIsDeletingOld(true);
    setBackupNotice(null);
    try {
      const result = await deleteOldRecords(olderThanDays);
      setShowCleanupModal(false);
      setBackupNotice({
        type: 'success',
        text: `Deleted ${result.deleted_applications} old application(s), ${result.deleted_invitations} invitation(s), and ${result.deleted_responses} response(s) (freed ~${result.freed_mb} MB).`,
      });
      await fetchStats();
    } catch (err: unknown) {
      setBackupNotice({
        type: 'error',
        text: err instanceof Error ? err.message : 'Failed to delete old records.',
      });
    } finally {
      setIsDeletingOld(false);
    }
  };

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
            Pipeline &amp; Recruitment Overview
          </h2>
          <p className="text-sm text-muted-text mt-1.5 max-w-2xl leading-relaxed">
            Monitor applicant intake, search and dispatch training opportunities, and track confirmed available candidates for upcoming projects.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 relative z-10 flex-shrink-0">
          <button
            onClick={handleDownloadFullZip}
            disabled={isDownloadingZip || isDownloadingBackup}
            className="inline-flex items-center space-x-1.5 px-4 py-2.5 text-xs font-semibold rounded-lg border border-brand-forest/30 bg-surface-leaf hover:bg-brand-leaf/15 text-brand-forest shadow-subtle transition-all disabled:opacity-50"
            title="Downloads Excel database backup plus all actual resume files in a resumes/ folder"
          >
            <FolderArchive className={`w-3.5 h-3.5 ${isDownloadingZip ? 'animate-bounce' : ''}`} />
            <span>{isDownloadingZip ? 'Zipping...' : 'Full Backup (.zip)'}</span>
          </button>
          <button
            onClick={handleDownloadBackup}
            disabled={isDownloadingBackup || isDownloadingZip}
            className="inline-flex items-center space-x-1.5 px-4 py-2.5 text-xs font-semibold rounded-lg border border-border-neutral bg-white hover:bg-surface-subtle text-brand-forest shadow-subtle transition-all disabled:opacity-50"
            title="Downloads Excel spreadsheet only with clickable resume links"
          >
            <Download className={`w-3.5 h-3.5 ${isDownloadingBackup ? 'animate-bounce' : ''}`} />
            <span>{isDownloadingBackup ? 'Exporting...' : 'Excel (.xlsx)'}</span>
          </button>
          <button
            onClick={openCleanupModal}
            className="inline-flex items-center space-x-1.5 px-4 py-2.5 text-xs font-semibold rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 shadow-subtle transition-all"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Delete Old Records</span>
          </button>
          <button
            onClick={fetchStats}
            disabled={isLoading}
            className="inline-flex items-center space-x-1.5 px-4 py-2.5 text-xs font-semibold rounded-lg border border-border-neutral bg-white hover:bg-surface-subtle text-on-surface shadow-subtle transition-all disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 text-brand-forest ${isLoading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
          <Button
            to="/admin/requirement-posts"
            variant="primary"
            size="md"
            rightIcon={<ArrowRight className="w-4 h-4" />}
          >
            Requirement Posts
          </Button>
        </div>
      </div>

      {/* Backup Notification Toast / Result Banner */}
      {backupNotice && (
        <div
          role="status"
          className={`flex items-center justify-between gap-3 p-4 rounded-xl text-sm border ${
            backupNotice.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-rose-50 border-rose-200 text-rose-800'
          }`}
        >
          <div className="flex items-center gap-2.5">
            {backupNotice.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 flex-shrink-0 text-emerald-600" />
            ) : (
              <XCircle className="w-4 h-4 flex-shrink-0 text-rose-600" />
            )}
            <span className="font-medium">{backupNotice.text}</span>
          </div>
          <button
            type="button"
            onClick={() => setBackupNotice(null)}
            aria-label="Dismiss backup notification"
            className="p-1 rounded-md hover:bg-black/5 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Backup Reminder Notification Banner */}
      {showBackupReminder && isBackupDue && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 bg-amber-50 border border-amber-200 text-amber-900 rounded-xl text-sm shadow-subtle">
          <div className="flex items-start sm:items-center gap-3">
            <div className="p-2 rounded-lg bg-amber-100 text-amber-700 flex-shrink-0">
              <Bell className="w-4 h-4" />
            </div>
            <div>
              <p className="font-bold text-amber-900">Database Backup Reminder</p>
              <p className="text-xs text-amber-800 mt-0.5">
                {lastBackupAt
                  ? `Your last Excel backup was downloaded on ${formatDate(lastBackupAt)}. Download a fresh backup to keep your records safe.`
                  : 'No Excel backup has been downloaded yet on this browser. Please download a database backup to keep your records safe.'}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 flex-shrink-0">
            <button
              type="button"
              onClick={handleDownloadFullZip}
              disabled={isDownloadingZip || isDownloadingBackup}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold transition-colors disabled:opacity-50"
            >
              <FolderArchive className="w-3.5 h-3.5" />
              <span>{isDownloadingZip ? 'Zipping...' : 'Download Full Backup (.zip)'}</span>
            </button>
            <button
              type="button"
              onClick={() => setShowBackupReminder(false)}
              aria-label="Dismiss backup reminder"
              className="p-1.5 rounded-lg hover:bg-amber-100 text-amber-700 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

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
          title="New Applications"
          value={stats?.new_applications ?? 0}
          subtitle="Awaiting initial review"
          icon={Clock}
          className="border-l-4 border-l-amber-500"
        />
        <StatCard
          title="Invitations Dispatched"
          value={stats?.total_invitations ?? 0}
          subtitle="Total opportunity invites sent"
          icon={Briefcase}
          className="border-l-4 border-l-blue-600"
        />
        <StatCard
          title="Available Candidates"
          value={stats?.available_count ?? 0}
          subtitle="Confirmed available for deployment"
          icon={CheckCircle2}
          className="border-l-4 border-l-emerald-600"
        />
      </div>

      {/* Section 1: Workflow Lifecycle Pillars */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Pillar A: Availability & Opportunity Responses */}
        <div className="bg-white border border-border-neutral rounded-2xl p-6 shadow-subtle flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-4 border-b border-border-subtle mb-4">
              <div className="flex items-center space-x-2.5">
                <div className="p-2 rounded-lg bg-emerald-50 text-emerald-700">
                  <CalendarCheck className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-display font-bold text-base text-on-surface">
                    Opportunity Availability
                  </h3>
                  <p className="text-xs text-muted-text">Candidate schedule confirmation responses</p>
                </div>
              </div>
              <Link
                to="/admin/recruited"
                className="text-xs font-bold text-brand-forest hover:text-brand-dark flex items-center gap-1"
              >
                <span>View Recruited</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div className="p-3 bg-emerald-50/70 rounded-xl text-center border border-emerald-100">
                <span className="text-[10px] uppercase font-bold text-emerald-800 tracking-wider block mb-1">
                  Available
                </span>
                <span className="text-2xl font-display font-extrabold text-emerald-700">
                  {stats?.available_count ?? 0}
                </span>
              </div>
              <div className="p-3 bg-rose-50/70 rounded-xl text-center border border-rose-100">
                <span className="text-[10px] uppercase font-bold text-rose-800 tracking-wider block mb-1">
                  Not Available
                </span>
                <span className="text-2xl font-display font-extrabold text-rose-700">
                  {stats?.not_available_count ?? 0}
                </span>
              </div>
              <div className="p-3 bg-amber-50/70 rounded-xl text-center border border-amber-100">
                <span className="text-[10px] uppercase font-bold text-amber-800 tracking-wider block mb-1">
                  No Response
                </span>
                <span className="text-2xl font-display font-extrabold text-amber-700">
                  {stats?.no_response_count ?? 0}
                </span>
              </div>
            </div>
          </div>
          <div className="mt-4 pt-3 border-t border-border-subtle flex items-center justify-between text-xs text-muted-text">
            <span>Direct YES / NO RSVP</span>
            <span className="font-semibold text-brand-forest">Expiring tokens &amp; email delivery</span>
          </div>
        </div>

        {/* Pillar B: Fast Dispatch Recruitment */}
        <div className="bg-white border border-border-neutral rounded-2xl p-6 shadow-subtle flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-4 border-b border-border-subtle mb-4">
              <div className="flex items-center space-x-2.5">
                <div className="p-2 rounded-lg bg-surface-leaf text-brand-forest">
                  <UserCheck className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-display font-bold text-base text-on-surface">
                    Recruitment Hub
                  </h3>
                  <p className="text-xs text-muted-text">Search candidates by role, domain, and dispatch invites</p>
                </div>
              </div>
              <Link
                to="/admin/recruited"
                className="text-xs font-bold text-brand-forest hover:text-brand-dark flex items-center gap-1"
              >
                <span>Recruited Candidates</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <p className="text-xs text-muted-text leading-relaxed mb-4">
              Match project requirements directly with registered trainers, faculty, and industry professionals. Dispatch customized opportunities with one-click availability RSVP.
            </p>
            <div className="flex items-center gap-3">
              <Button
                to="/admin/requirement-posts"
                variant="outline"
                size="sm"
                className="w-full text-center justify-center font-bold"
              >
                New Requirement Post
              </Button>
              <Button
                to="/admin/recruited"
                variant="primary"
                size="sm"
                className="w-full text-center justify-center font-bold"
              >
                View Confirmed Available
              </Button>
            </div>
          </div>
          <div className="mt-4 pt-3 border-t border-border-subtle flex items-center justify-between text-xs text-muted-text">
            <span>Role &amp; Category Filters</span>
            <span className="font-semibold text-brand-forest">Instant Opportunity Dispatch</span>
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
                label: 'Trainers',
                key: 'trainer',
                icon: Briefcase,
              },
              {
                label: 'Faculty',
                key: 'faculty',
                icon: GraduationCap,
              },
              {
                label: 'Working Professionals',
                key: 'professional',
                icon: UserCheck,
              },
              {
                label: 'Freelancers',
                key: 'freelancer',
                icon: Sparkles,
              },
              {
                label: 'Available for Job',
                key: 'available_for_job',
                icon: Award,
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
                        {app.interested_area} • <span className="capitalize font-medium">{app.profile_type?.replace(/_/g, ' ')}</span>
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

      {/* Delete Old Records Confirmation Modal */}
      {showCleanupModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 backdrop-blur-sm p-4">
          <div className="bg-white rounded-2xl border border-border-neutral shadow-xl max-w-md w-full p-6 space-y-5">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-rose-50 text-rose-600 border border-rose-100">
                  <AlertTriangle className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-display font-bold text-lg text-on-surface">
                    Delete Old Records
                  </h3>
                  <p className="text-xs text-muted-text">
                    Free up Neon PostgreSQL storage by removing old applications.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowCleanupModal(false)}
                className="p-1 rounded-lg hover:bg-surface-subtle text-muted-text"
                aria-label="Close modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2">
              <label className="block text-xs font-bold uppercase tracking-wider text-muted-text">
                Delete applications older than
              </label>
              <div className="grid grid-cols-4 gap-2">
                {[30, 90, 180, 365].map((days) => (
                  <button
                    key={days}
                    type="button"
                    onClick={() => handleDaysChange(days)}
                    className={`py-2 rounded-lg text-xs font-semibold border transition-colors ${
                      olderThanDays === days
                        ? 'bg-brand-forest text-white border-brand-forest'
                        : 'bg-white text-on-surface border-border-neutral hover:bg-surface-subtle'
                    }`}
                  >
                    {days} days
                  </button>
                ))}
              </div>
            </div>

            <div className="p-4 rounded-xl bg-surface-subtle border border-border-neutral text-sm space-y-1.5">
              {isLoadingPreview ? (
                <p className="text-xs text-muted-text">Checking matching records...</p>
              ) : oldPreview ? (
                <>
                  <div className="flex justify-between">
                    <span className="text-muted-text text-xs">Applications to delete</span>
                    <span className="font-bold text-on-surface">{oldPreview.applications_count}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-text text-xs">Linked invitations</span>
                    <span className="font-bold text-on-surface">{oldPreview.invitations_count}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-text text-xs">Linked requirement responses</span>
                    <span className="font-bold text-on-surface">{oldPreview.responses_count}</span>
                  </div>
                  <div className="flex justify-between pt-1.5 border-t border-border-subtle">
                    <span className="text-muted-text text-xs">Estimated resume space freed</span>
                    <span className="font-bold text-emerald-700">~{oldPreview.freed_mb} MB</span>
                  </div>
                </>
              ) : null}
            </div>

            <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 flex items-center justify-between gap-2 text-xs text-amber-900">
              <span>Download a backup before deleting old records.</span>
              <button
                type="button"
                onClick={handleDownloadFullZip}
                disabled={isDownloadingZip}
                className="font-bold underline hover:text-amber-700 flex-shrink-0"
              >
                {isDownloadingZip ? 'Zipping...' : 'Backup (.zip)'}
              </button>
            </div>

            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setShowCleanupModal(false)}
                className="px-4 py-2 rounded-lg text-xs font-semibold border border-border-neutral bg-white hover:bg-surface-subtle text-on-surface"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDeleteOld}
                disabled={isDeletingOld || isLoadingPreview || !oldPreview || oldPreview.applications_count === 0}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold bg-rose-600 hover:bg-rose-700 text-white disabled:opacity-50 transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>{isDeletingOld ? 'Deleting...' : 'Delete Permanently'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
