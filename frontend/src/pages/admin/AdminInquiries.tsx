import React, { useState, useEffect, useCallback } from 'react';
import {
  Search,
  Mail,
  Phone,
  Trash2,
  RefreshCw,
  MessageSquare,
  AlertCircle,
  Calendar,
} from 'lucide-react';
import {
  getInquiries,
  updateInquiryStatus,
  deleteInquiry,
  type ContactInquiryItem,
  type InquiryStatus,
} from '../../services/adminApi';
import { INQUIRY_WITH_SUBCATEGORIES, COURSE_SUBCATEGORIES } from '../../data/inquiryCourses';

const INQUIRY_TYPES = [
  'all',
  'College Training Partnership',
  'Student Course Enrollment',
  'Placement Support',
  'Become a Trainer',
  'General Question',
];

const STATUS_STYLES: Record<InquiryStatus, string> = {
  New: 'bg-amber-50 text-amber-800 border-amber-200',
  Contacted: 'bg-blue-50 text-blue-800 border-blue-200',
  Resolved: 'bg-emerald-50 text-emerald-800 border-emerald-200',
};

export const AdminInquiries: React.FC = () => {
  const [inquiries, setInquiries] = useState<ContactInquiryItem[]>([]);
  const [newCount, setNewCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');
  const [subCategoryFilter, setSubCategoryFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [busyId, setBusyId] = useState<number | null>(null);

  const showSubCategoryFilter = INQUIRY_WITH_SUBCATEGORIES.has(typeFilter);

  const loadInquiries = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await getInquiries({
        inquiryType: typeFilter,
        subCategory: showSubCategoryFilter ? subCategoryFilter : 'all',
        status: statusFilter,
        search,
      });
      setInquiries(data.items);
      setNewCount(data.new_count);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to load inquiries.');
    } finally {
      setLoading(false);
    }
  }, [typeFilter, subCategoryFilter, showSubCategoryFilter, statusFilter, search]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadInquiries();
    }, 200);
    return () => clearTimeout(timer);
  }, [loadInquiries]);

  const handleStatusChange = async (id: number, status: InquiryStatus) => {
    setBusyId(id);
    setError(null);
    try {
      const updated = await updateInquiryStatus(id, status);
      setInquiries((prev) => prev.map((item) => (item.id === id ? updated : item)));
      void loadInquiries();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to update status.');
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (id: number, name: string) => {
    if (!window.confirm(`Delete inquiry from "${name}"? This cannot be undone.`)) {
      return;
    }
    setBusyId(id);
    setError(null);
    try {
      await deleteInquiry(id);
      setInquiries((prev) => prev.filter((item) => item.id !== id));
      void loadInquiries();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to delete inquiry.');
    } finally {
      setBusyId(null);
    }
  };

  const formatDate = (iso: string) => {
    try {
      return new Date(iso).toLocaleString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return iso;
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-on-surface flex items-center gap-2.5">
            <span>Contact Inquiries</span>
            {newCount > 0 && (
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-100 text-amber-800 border border-amber-200">
                {newCount} New
              </span>
            )}
          </h1>
          <p className="text-sm text-muted-text mt-1">
            Messages submitted from the public Contact page Direct Inquiry Form.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void loadInquiries()}
          disabled={loading}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium bg-white border border-border-neutral text-on-surface hover:border-brand-forest hover:text-brand-forest transition-colors self-start sm:self-center disabled:opacity-60"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          <span>Refresh</span>
        </button>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-xl border border-border-neutral p-4 shadow-sm space-y-3">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-5 relative">
            <Search className="w-4 h-4 text-muted-text absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, email, phone, course, or message..."
              className="w-full text-sm pl-10 pr-3.5 py-2 rounded-lg border border-border-neutral focus:border-brand-forest focus:ring-1 focus:ring-brand-forest outline-none"
            />
          </div>

          <div className="md:col-span-4">
            <select
              value={typeFilter}
              onChange={(e) => {
                const value = e.target.value;
                setTypeFilter(value);
                if (!INQUIRY_WITH_SUBCATEGORIES.has(value)) {
                  setSubCategoryFilter('all');
                }
              }}
              className="w-full text-sm px-3.5 py-2 rounded-lg border border-border-neutral bg-white focus:border-brand-forest focus:ring-1 focus:ring-brand-forest outline-none"
            >
              {INQUIRY_TYPES.map((type) => (
                <option key={type} value={type}>
                  {type === 'all' ? 'All Inquiry Types' : type}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-3">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-full text-sm px-3.5 py-2 rounded-lg border border-border-neutral bg-white focus:border-brand-forest focus:ring-1 focus:ring-brand-forest outline-none"
            >
              <option value="all">All Statuses</option>
              <option value="New">New</option>
              <option value="Contacted">Contacted</option>
              <option value="Resolved">Resolved</option>
            </select>
          </div>
        </div>

        {showSubCategoryFilter && (
          <div className="flex flex-col sm:flex-row sm:items-center gap-2 pt-2 border-t border-border-neutral/70">
            <label className="text-xs font-semibold text-on-surface-variant whitespace-nowrap">
              Sub-Category:
            </label>
            <select
              value={subCategoryFilter}
              onChange={(e) => setSubCategoryFilter(e.target.value)}
              className="w-full sm:w-80 text-sm px-3.5 py-2 rounded-lg border border-border-neutral bg-white focus:border-brand-forest focus:ring-1 focus:ring-brand-forest outline-none"
            >
              <option value="all">All Courses / Domains</option>
              {COURSE_SUBCATEGORIES.map((course) => (
                <option key={course} value={course}>
                  {course}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {/* Error Banner */}
      {error && (
        <div className="p-3.5 rounded-lg bg-red-50 border border-red-200 text-sm text-red-700 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* List */}
      {loading && inquiries.length === 0 ? (
        <div className="bg-white rounded-xl border border-border-neutral p-12 text-center text-sm text-muted-text">
          Loading inquiries...
        </div>
      ) : inquiries.length === 0 ? (
        <div className="bg-white rounded-xl border border-border-neutral p-12 text-center space-y-2">
          <MessageSquare className="w-8 h-8 text-muted-text/60 mx-auto" />
          <p className="text-sm font-semibold text-on-surface">No inquiries found</p>
          <p className="text-xs text-muted-text">
            Try clearing your filters or check back once someone submits the Contact form.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {inquiries.map((inquiry) => (
            <div
              key={inquiry.id}
              className="bg-white rounded-xl border border-border-neutral p-5 sm:p-6 shadow-sm space-y-4"
            >
              <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-display text-lg font-bold text-on-surface">
                      {inquiry.name}
                    </h3>
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-surface-leaf text-brand-forest border border-brand-leaf/20">
                      {inquiry.inquiry_type}
                    </span>
                    <span
                      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ${
                        STATUS_STYLES[inquiry.status] || STATUS_STYLES.New
                      }`}
                    >
                      {inquiry.status}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-xs text-muted-text">
                    <a
                      href={`mailto:${inquiry.email}`}
                      className="inline-flex items-center gap-1.5 hover:text-brand-forest hover:underline"
                    >
                      <Mail className="w-3.5 h-3.5" />
                      <span>{inquiry.email}</span>
                    </a>
                    <a
                      href={`tel:${inquiry.phone}`}
                      className="inline-flex items-center gap-1.5 hover:text-brand-forest hover:underline"
                    >
                      <Phone className="w-3.5 h-3.5" />
                      <span>{inquiry.phone}</span>
                    </a>
                    <span className="inline-flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5" />
                      <span>{formatDate(inquiry.created_at)}</span>
                    </span>
                  </div>
                </div>

                {/* Actions */}
                <div className="flex items-center gap-2 self-start">
                  <select
                    value={inquiry.status}
                    disabled={busyId === inquiry.id}
                    onChange={(e) =>
                      void handleStatusChange(inquiry.id, e.target.value as InquiryStatus)
                    }
                    className="text-xs font-medium px-3 py-1.5 rounded-lg border border-border-neutral bg-white focus:border-brand-forest focus:ring-1 focus:ring-brand-forest outline-none disabled:opacity-60"
                  >
                    <option value="New">New</option>
                    <option value="Contacted">Contacted</option>
                    <option value="Resolved">Resolved</option>
                  </select>

                  <button
                    type="button"
                    disabled={busyId === inquiry.id}
                    onClick={() => void handleDelete(inquiry.id, inquiry.name)}
                    title="Delete inquiry"
                    className="p-2 rounded-lg text-rose-600 hover:bg-rose-50 border border-transparent hover:border-rose-200 transition-colors disabled:opacity-60"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Selected Sub-Categories */}
              {inquiry.sub_categories.length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {inquiry.sub_categories.map((course) => (
                    <span
                      key={course}
                      className="text-[11px] font-medium px-2.5 py-1 rounded-full bg-surface-subtle text-on-surface-variant border border-border-neutral"
                    >
                      {course}
                    </span>
                  ))}
                </div>
              )}

              {/* Message */}
              <div className="p-3.5 rounded-lg bg-surface-subtle/60 border border-border-neutral/70 text-sm text-on-surface whitespace-pre-wrap leading-relaxed">
                {inquiry.message}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
