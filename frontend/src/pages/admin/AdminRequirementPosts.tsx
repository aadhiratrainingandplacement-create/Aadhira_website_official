import React, { useState, useEffect } from 'react';
import {
  Megaphone,
  Plus,
  Trash2,
  Calendar,
  Building2,
  MapPin,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Send,
  AlertCircle,
  RefreshCw,
  X,
  Lock,
} from 'lucide-react';
import {
  type RequirementPostListItem,
  type RequirementPostBreakdown,
  getRequirementPosts,
  createRequirementPost,
  closeRequirementPost,
  getRequirementBreakdown,
} from '../../services/adminApi';

export const AdminRequirementPosts: React.FC = () => {
  const [posts, setPosts] = useState<RequirementPostListItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [successToast, setSuccessToast] = useState<string | null>(null);

  // Form State
  const [role, setRole] = useState('');
  const [noOfDays, setNoOfDays] = useState<number>(3);
  const [trainersRequired, setTrainersRequired] = useState<number>(2);
  const [dates, setDates] = useState<string[]>(['']);
  const [locationColleges, setLocationColleges] = useState<{ location: string; colleges: string[] }[]>([
    { location: '', colleges: [''] },
  ]);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Drill-down State: key is postId
  const [expandedPostId, setExpandedPostId] = useState<number | null>(null);
  const [breakdown, setBreakdown] = useState<RequirementPostBreakdown | null>(null);
  const [loadingBreakdown, setLoadingBreakdown] = useState(false);
  const [selectedLocation, setSelectedLocation] = useState<string | null>(null);
  const [selectedCollege, setSelectedCollege] = useState<string | null>(null);

  const fetchPosts = async () => {
    try {
      setIsLoading(true);
      setError(null);
      const data = await getRequirementPosts();
      setPosts(data);
    } catch (err: any) {
      setError(err.message || 'Failed to load requirement posts.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchPosts();
  }, []);

  const handleAddDate = () => setDates([...dates, '']);
  const handleRemoveDate = (index: number) => {
    if (dates.length > 1) {
      setDates(dates.filter((_, i) => i !== index));
    }
  };
  const handleDateChange = (index: number, val: string) => {
    const updated = [...dates];
    updated[index] = val;
    setDates(updated);
  };

  const handleAddLocation = () => {
    setLocationColleges([...locationColleges, { location: '', colleges: [''] }]);
  };

  const handleRemoveLocation = (locIdx: number) => {
    if (locationColleges.length > 1) {
      setLocationColleges(locationColleges.filter((_, idx) => idx !== locIdx));
    }
  };

  const handleLocationNameChange = (locIdx: number, val: string) => {
    const updated = [...locationColleges];
    updated[locIdx].location = val;
    setLocationColleges(updated);
  };

  const handleAddCollegeToLocation = (locIdx: number) => {
    const updated = [...locationColleges];
    updated[locIdx].colleges.push('');
    setLocationColleges(updated);
  };

  const handleRemoveCollegeFromLocation = (locIdx: number, colIdx: number) => {
    const updated = [...locationColleges];
    if (updated[locIdx].colleges.length > 1) {
      updated[locIdx].colleges = updated[locIdx].colleges.filter((_, idx) => idx !== colIdx);
      setLocationColleges(updated);
    }
  };

  const handleCollegeChangeInLocation = (locIdx: number, colIdx: number, val: string) => {
    const updated = [...locationColleges];
    updated[locIdx].colleges[colIdx] = val;
    setLocationColleges(updated);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanDates = dates.map((d) => d.trim()).filter(Boolean);
    const cleanLocationColleges = locationColleges
      .map((lc) => ({
        location: lc.location.trim(),
        colleges: lc.colleges.map((c) => c.trim()).filter(Boolean),
      }))
      .filter((lc) => lc.location.length > 0);

    if (!role.trim()) {
      alert('Please specify a role.');
      return;
    }
    if (cleanDates.length === 0) {
      alert('Please add at least one date.');
      return;
    }
    if (cleanLocationColleges.length === 0) {
      alert('Please add at least one location.');
      return;
    }
    for (const lc of cleanLocationColleges) {
      if (lc.colleges.length === 0) {
        alert(`Please add at least one college for location "${lc.location}".`);
        return;
      }
    }

    try {
      setIsSubmitting(true);
      setError(null);
      const res = await createRequirementPost({
        role: role.trim(),
        no_of_days: Number(noOfDays),
        dates: cleanDates,
        location_colleges: cleanLocationColleges,
        trainers_required: Number(trainersRequired),
      });

      setSuccessToast(
        `Requirement post created! Matched ${res.matched_count} candidate(s) and dispatched ${res.emailed_count} email invitation(s).`
      );
      // Reset form
      setRole('');
      setDates(['']);
      setLocationColleges([{ location: '', colleges: [''] }]);
      fetchPosts();
    } catch (err: any) {
      setError(err.message || 'Failed to broadcast requirement post.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleClosePost = async (id: number) => {
    if (!window.confirm('Are you sure you want to close this requirement? It will no longer accept responses.')) {
      return;
    }
    try {
      await closeRequirementPost(id);
      setSuccessToast('Requirement post marked as CLOSED.');
      fetchPosts();
      if (expandedPostId === id) {
        loadBreakdown(id);
      }
    } catch (err: any) {
      alert(err.message || 'Failed to close requirement.');
    }
  };

  const loadBreakdown = async (id: number) => {
    try {
      setLoadingBreakdown(true);
      const data = await getRequirementBreakdown(id);
      setBreakdown(data);
      // Default to first location if available
      if (data.locations_breakdown.length > 0) {
        setSelectedLocation(data.locations_breakdown[0].name);
        if (data.locations_breakdown[0].colleges.length > 0) {
          setSelectedCollege(data.locations_breakdown[0].colleges[0].name);
        }
      }
    } catch (err: any) {
      alert(err.message || 'Failed to load breakdown.');
    } finally {
      setLoadingBreakdown(false);
    }
  };

  const toggleExpand = (id: number) => {
    if (expandedPostId === id) {
      setExpandedPostId(null);
      setBreakdown(null);
      setSelectedLocation(null);
      setSelectedCollege(null);
    } else {
      setExpandedPostId(id);
      loadBreakdown(id);
    }
  };

  const activePosts = posts.filter((p) => p.status === 'ACTIVE');
  const closedPosts = posts.filter((p) => p.status === 'CLOSED');

  return (
    <div className="space-y-8 pb-16">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Megaphone className="w-5 h-5 text-brand-forest" />
            <span className="text-xs font-bold uppercase tracking-wider text-brand-forest">
              TRAINER REQUIREMENT BROADCAST
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-display font-extrabold text-on-surface">
            Requirement Posts (Req Post)
          </h1>
          <p className="text-sm text-muted-text mt-1">
            Broadcast targeted multi-day training requirements to matching candidates and collect structured Location &amp; College preferences.
          </p>
        </div>

        <button
          onClick={fetchPosts}
          disabled={isLoading}
          className="inline-flex items-center space-x-1.5 px-4 py-2.5 text-xs font-semibold rounded-lg border border-border-neutral bg-white hover:bg-surface-subtle text-on-surface shadow-subtle transition-all disabled:opacity-50"
        >
          <RefreshCw className={`w-3.5 h-3.5 text-brand-forest ${isLoading ? 'animate-spin' : ''}`} />
          <span>Refresh</span>
        </button>
      </div>

      {/* Success Notification */}
      {successToast && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl text-sm flex items-center justify-between shadow-subtle animate-fade-in">
          <div className="flex items-center gap-3">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 flex-shrink-0" />
            <span className="font-semibold">{successToast}</span>
          </div>
          <button onClick={() => setSuccessToast(null)} className="text-emerald-700 hover:text-emerald-900">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Error Banner */}
      {error && (
        <div className="p-4 bg-rose-50 border border-rose-200 text-rose-800 rounded-xl text-sm flex items-center gap-3 shadow-subtle">
          <AlertCircle className="w-5 h-5 text-rose-600 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* 1. BROADCAST CREATION FORM */}
      <div className="bg-white border border-border-neutral rounded-2xl p-6 sm:p-8 shadow-card space-y-6">
        <div className="flex items-center justify-between border-b border-border-neutral pb-4">
          <div>
            <h2 className="text-lg font-bold text-on-surface">Create New Requirement Post</h2>
            <p className="text-xs text-muted-text">Auto-matches candidates by Role/Skills and emails each candidate a secure response link.</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-4">
            {/* Role */}
            <div className="sm:col-span-6 space-y-1.5">
              <label className="block text-xs font-bold text-on-surface uppercase tracking-wider">
                Role / Technology Keyword <span className="text-rose-600">*</span>
              </label>
              <input
                type="text"
                value={role}
                onChange={(e) => setRole(e.target.value)}
                placeholder="e.g. Java, Python, AI/ML, Full Stack"
                required
                className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-border-neutral bg-surface-subtle/50 text-on-surface focus:outline-none focus:bg-white focus:border-brand-forest focus:ring-1 focus:ring-brand-forest font-medium"
              />
            </div>

            {/* No of Days */}
            <div className="sm:col-span-3 space-y-1.5">
              <label className="block text-xs font-bold text-on-surface uppercase tracking-wider">
                No. of Days <span className="text-rose-600">*</span>
              </label>
              <input
                type="number"
                min="1"
                max="365"
                value={noOfDays}
                onChange={(e) => setNoOfDays(Number(e.target.value))}
                required
                className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-border-neutral bg-surface-subtle/50 text-on-surface focus:outline-none focus:bg-white focus:border-brand-forest focus:ring-1 focus:ring-brand-forest font-medium"
              />
            </div>

            {/* Trainers Required */}
            <div className="sm:col-span-3 space-y-1.5">
              <label className="block text-xs font-bold text-on-surface uppercase tracking-wider">
                Trainers Needed <span className="text-rose-600">*</span>
              </label>
              <input
                type="number"
                min="1"
                max="100"
                value={trainersRequired}
                onChange={(e) => setTrainersRequired(Number(e.target.value))}
                required
                className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-border-neutral bg-surface-subtle/50 text-on-surface focus:outline-none focus:bg-white focus:border-brand-forest focus:ring-1 focus:ring-brand-forest font-medium"
              />
            </div>
          </div>

          {/* Repeatable Dates */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="block text-xs font-bold text-on-surface uppercase tracking-wider flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-brand-forest" />
                Individual Specific Dates <span className="text-rose-600">*</span>
              </label>
              <button
                type="button"
                onClick={handleAddDate}
                className="inline-flex items-center gap-1 text-xs font-bold text-brand-forest hover:text-brand-forest-dark"
              >
                <Plus className="w-3.5 h-3.5" />
                Add Another Date
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {dates.map((d, index) => (
                <div key={index} className="flex items-center gap-1.5">
                  <input
                    type="text"
                    value={d}
                    onChange={(e) => handleDateChange(index, e.target.value)}
                    placeholder="e.g. 06-10-2026"
                    required
                    className="flex-1 px-3 py-2 text-sm rounded-lg border border-border-neutral bg-surface-subtle/50 text-on-surface focus:outline-none focus:bg-white focus:border-brand-forest font-medium"
                  />
                  {dates.length > 1 && (
                    <button
                      type="button"
                      onClick={() => handleRemoveDate(index)}
                      className="p-2 text-rose-500 hover:text-rose-700 hover:bg-rose-50 rounded-lg transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Repeatable Locations with Nested Colleges */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <label className="block text-xs font-bold text-on-surface uppercase tracking-wider flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-brand-forest" />
                Locations &amp; Associated Colleges <span className="text-rose-600">*</span>
              </label>
              <button
                type="button"
                onClick={handleAddLocation}
                className="inline-flex items-center gap-1 text-xs font-bold text-brand-forest hover:text-brand-forest-dark"
              >
                <Plus className="w-3.5 h-3.5" />
                Add Another Location
              </button>
            </div>

            <div className="space-y-4">
              {locationColleges.map((locItem, locIdx) => (
                <div key={locIdx} className="p-4 rounded-xl border border-border-neutral bg-surface-subtle/30 space-y-3">
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={locItem.location}
                      onChange={(e) => handleLocationNameChange(locIdx, e.target.value)}
                      placeholder={`Location #${locIdx + 1} (e.g. Salem)`}
                      required
                      className="flex-1 px-3 py-2 text-sm rounded-lg border border-border-neutral bg-white text-on-surface focus:outline-none focus:border-brand-forest font-semibold"
                    />
                    {locationColleges.length > 1 && (
                      <button
                        type="button"
                        onClick={() => handleRemoveLocation(locIdx)}
                        className="p-2 text-rose-500 hover:text-rose-700 hover:bg-rose-50 rounded-lg transition-colors text-xs font-semibold flex items-center gap-1"
                        title="Remove this location"
                      >
                        <Trash2 className="w-4 h-4" />
                        <span className="hidden sm:inline">Remove Location</span>
                      </button>
                    )}
                  </div>

                  <div className="pl-4 border-l-2 border-brand-forest/30 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-muted-text flex items-center gap-1">
                        <Building2 className="w-3 h-3" />
                        Colleges at {locItem.location || `Location #${locIdx + 1}`}:
                      </span>
                      <button
                        type="button"
                        onClick={() => handleAddCollegeToLocation(locIdx)}
                        className="text-xs font-bold text-brand-forest hover:text-brand-forest-dark flex items-center gap-1"
                      >
                        <Plus className="w-3 h-3" />
                        Add College
                      </button>
                    </div>
                    <div className="space-y-2">
                      {locItem.colleges.map((col, colIdx) => (
                        <div key={colIdx} className="flex items-center gap-1.5">
                          <input
                            type="text"
                            value={col}
                            onChange={(e) => handleCollegeChangeInLocation(locIdx, colIdx, e.target.value)}
                            placeholder="e.g. Sona College of Technology"
                            required
                            className="flex-1 px-3 py-1.5 text-xs rounded-lg border border-border-neutral bg-white text-on-surface focus:outline-none focus:border-brand-forest"
                          />
                          {locItem.colleges.length > 1 && (
                            <button
                              type="button"
                              onClick={() => handleRemoveCollegeFromLocation(locIdx, colIdx)}
                              className="p-1.5 text-rose-500 hover:text-rose-700 rounded transition-colors"
                              title="Remove college"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Submit Action */}
          <div className="flex justify-end pt-2">
            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-brand-forest hover:bg-brand-forest-dark text-white font-bold text-sm shadow-subtle transition-all disabled:opacity-50"
            >
              <Send className="w-4 h-4" />
              <span>{isSubmitting ? 'Matching & Dispatching Emails...' : 'Broadcast Requirement Post'}</span>
            </button>
          </div>
        </form>
      </div>

      {/* 2. ACTIVE REQUIREMENTS */}
      <div className="space-y-4">
        <h2 className="text-xl font-display font-extrabold text-on-surface flex items-center gap-2">
          <span>Active Requirements</span>
          <span className="text-xs px-2.5 py-0.5 rounded-full bg-brand-forest/10 text-brand-forest font-bold">
            {activePosts.length} Active
          </span>
        </h2>

        {activePosts.length === 0 && !isLoading && (
          <div className="bg-white border border-border-neutral rounded-2xl p-8 text-center text-sm text-muted-text">
            No active requirement posts found. Use the form above to broadcast an opportunity.
          </div>
        )}

        <div className="space-y-4">
          {activePosts.map((post) => (
            <div key={post.id} className="bg-white border border-border-neutral rounded-2xl shadow-card overflow-hidden">
              <div
                onClick={() => toggleExpand(post.id)}
                className="p-6 cursor-pointer hover:bg-surface-subtle/50 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="space-y-2">
                  <div className="flex items-center gap-2.5">
                    <h3 className="text-lg font-bold text-on-surface">{post.role}</h3>
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800">
                      ACTIVE
                    </span>
                    <span className="text-xs text-muted-text font-medium">
                      {post.trainers_required} Trainer(s) Needed &bull; {post.no_of_days} Day(s)
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 text-xs text-muted-text">
                    <span className="font-semibold text-on-surface">Dates:</span>
                    {post.dates.map((d) => (
                      <span key={d} className="px-2 py-0.5 rounded-md bg-surface-subtle border border-border-neutral">
                        {d}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="flex items-center gap-4">
                  {/* Response Metric Badges */}
                  <div className="flex items-center gap-2 text-xs">
                    <span className="px-3 py-1.5 rounded-lg bg-emerald-50 text-emerald-800 font-bold border border-emerald-200">
                      {post.available_count} Available
                    </span>
                    <span className="px-3 py-1.5 rounded-lg bg-rose-50 text-rose-800 font-bold border border-rose-200">
                      {post.not_available_count} Not Available
                    </span>
                    <span className="px-3 py-1.5 rounded-lg bg-amber-50 text-amber-800 font-bold border border-amber-200">
                      {post.pending_count} Pending
                    </span>
                  </div>

                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleClosePost(post.id);
                    }}
                    className="px-3 py-1.5 text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors border border-slate-300"
                  >
                    Close
                  </button>

                  <div className="text-muted-text">
                    {expandedPostId === post.id ? <ChevronDown className="w-5 h-5" /> : <ChevronRight className="w-5 h-5" />}
                  </div>
                </div>
              </div>

              {/* 3-LEVEL DRILL-DOWN EXPANSION */}
              {expandedPostId === post.id && (
                <div className="border-t border-border-neutral bg-surface-subtle/30 p-6 space-y-6">
                  {loadingBreakdown && (
                    <div className="text-center py-6 text-xs font-semibold text-muted-text">
                      Loading drill-down breakdown...
                    </div>
                  )}

                  {!loadingBreakdown && breakdown && (
                    <div className="space-y-6">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold uppercase tracking-wider text-muted-text">
                          Candidate Availability Breakdown
                        </span>
                        <span className="text-xs font-semibold text-muted-text">
                          Total Matched &amp; Emailed: <strong>{breakdown.total_matched}</strong>
                        </span>
                      </div>

                      {/* Level 1: Locations */}
                      <div className="space-y-2">
                        <span className="text-xs font-bold text-on-surface">Level 1: Locations</span>
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                          {breakdown.locations_breakdown.map((loc) => (
                            <button
                              key={loc.name}
                              onClick={() => {
                                setSelectedLocation(loc.name);
                                if (loc.colleges.length > 0) {
                                  setSelectedCollege(loc.colleges[0].name);
                                }
                              }}
                              className={`p-3 rounded-xl border text-left transition-all ${
                                selectedLocation === loc.name
                                  ? 'border-brand-forest bg-brand-forest/10 ring-2 ring-brand-forest/20'
                                  : 'border-border-neutral bg-white hover:bg-surface-subtle'
                              }`}
                            >
                              <div className="flex items-center justify-between">
                                <span className="font-bold text-sm text-on-surface">{loc.name}</span>
                                <span className="px-2 py-0.5 rounded-full text-xs font-extrabold bg-emerald-100 text-emerald-800">
                                  {loc.available_count}
                                </span>
                              </div>
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* Level 2: Colleges under Selected Location */}
                      {selectedLocation && (
                        <div className="space-y-2 pt-2 border-t border-border-neutral/70">
                          <span className="text-xs font-bold text-on-surface">
                            Level 2: Colleges under Location "{selectedLocation}"
                          </span>
                          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                            {breakdown.locations_breakdown
                              .find((l) => l.name === selectedLocation)
                              ?.colleges.map((col) => (
                                <button
                                  key={col.name}
                                  onClick={() => setSelectedCollege(col.name)}
                                  className={`p-3 rounded-xl border text-left transition-all ${
                                    selectedCollege === col.name
                                      ? 'border-brand-forest bg-brand-forest/10 ring-2 ring-brand-forest/20'
                                      : 'border-border-neutral bg-white hover:bg-surface-subtle'
                                  }`}
                                >
                                  <div className="flex items-center justify-between">
                                    <span className="font-bold text-xs text-on-surface">{col.name}</span>
                                    <span className="px-2 py-0.5 rounded-full text-[11px] font-extrabold bg-emerald-100 text-emerald-800">
                                      {col.available_count}
                                    </span>
                                  </div>
                                </button>
                              ))}
                          </div>
                        </div>
                      )}

                      {/* Level 3: Candidate Names for Selected Location + College */}
                      {selectedLocation && selectedCollege && (
                        <div className="space-y-2 pt-2 border-t border-border-neutral/70">
                          <span className="text-xs font-bold text-on-surface">
                            Level 3: Confirmed Available Candidates ({selectedLocation} &bull; {selectedCollege})
                          </span>

                          {(() => {
                            const candidates =
                              breakdown.locations_breakdown
                                .find((l) => l.name === selectedLocation)
                                ?.colleges.find((c) => c.name === selectedCollege)?.candidates || [];

                            if (candidates.length === 0) {
                              return (
                                <div className="p-4 bg-white rounded-xl border border-border-neutral text-xs text-muted-text text-center">
                                  No candidates have chosen this Location and College yet.
                                </div>
                              );
                            }

                            return (
                              <div className="bg-white rounded-xl border border-border-neutral overflow-hidden">
                                <table className="w-full text-left text-xs">
                                  <thead className="bg-surface-subtle border-b border-border-neutral text-muted-text uppercase font-semibold">
                                    <tr>
                                      <th className="p-3">Candidate Name</th>
                                      <th className="p-3">Email</th>
                                      <th className="p-3">Phone</th>
                                      <th className="p-3">Current Role</th>
                                      <th className="p-3">Responded At</th>
                                    </tr>
                                  </thead>
                                  <tbody className="divide-y divide-border-neutral">
                                    {candidates.map((cand) => (
                                      <tr key={cand.id} className="hover:bg-surface-subtle/50">
                                        <td className="p-3 font-bold text-on-surface">{cand.name}</td>
                                        <td className="p-3 text-muted-text">{cand.email}</td>
                                        <td className="p-3 text-muted-text">{cand.phone || '—'}</td>
                                        <td className="p-3 text-muted-text">{cand.current_role || '—'}</td>
                                        <td className="p-3 text-muted-text">
                                          {cand.responded_at ? new Date(cand.responded_at).toLocaleString() : '—'}
                                        </td>
                                      </tr>
                                    ))}
                                  </tbody>
                                </table>
                              </div>
                            );
                          })()}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* 3. CLOSED REQUIREMENTS SECTION */}
      {closedPosts.length > 0 && (
        <div className="space-y-4 pt-6 border-t border-border-neutral">
          <h2 className="text-xl font-display font-extrabold text-muted-text flex items-center gap-2">
            <Lock className="w-4 h-4" />
            <span>Closed Requirements</span>
            <span className="text-xs px-2.5 py-0.5 rounded-full bg-slate-200 text-slate-700 font-bold">
              {closedPosts.length} Closed
            </span>
          </h2>

          <div className="space-y-4 opacity-90">
            {closedPosts.map((post) => (
              <div key={post.id} className="bg-white border border-border-neutral rounded-2xl shadow-subtle overflow-hidden">
                <div
                  onClick={() => toggleExpand(post.id)}
                  className="p-6 cursor-pointer hover:bg-surface-subtle/50 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="space-y-2">
                    <div className="flex items-center gap-2.5">
                      <h3 className="text-lg font-bold text-on-surface">{post.role}</h3>
                      <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-slate-100 text-slate-600 border border-slate-300">
                        CLOSED
                      </span>
                      <span className="text-xs text-muted-text font-medium">
                        {post.trainers_required} Trainer(s) &bull; {post.no_of_days} Day(s)
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 text-xs text-muted-text">
                      <span className="font-semibold text-on-surface">Dates:</span>
                      {post.dates.map((d) => (
                        <span key={d} className="px-2 py-0.5 rounded-md bg-surface-subtle border border-border-neutral">
                          {d}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="flex items-center gap-4">
                    <div className="flex items-center gap-2 text-xs">
                      <span className="px-3 py-1.5 rounded-lg bg-emerald-50 text-emerald-800 font-bold border border-emerald-200">
                        {post.available_count} Available
                      </span>
                      <span className="px-3 py-1.5 rounded-lg bg-rose-50 text-rose-800 font-bold border border-rose-200">
                        {post.not_available_count} Not Available
                      </span>
                      <span className="px-3 py-1.5 rounded-lg bg-slate-100 text-slate-700 font-bold border border-slate-200">
                        {post.pending_count} Pending
                      </span>
                    </div>
                    <div className="text-muted-text">
                      {expandedPostId === post.id ? <ChevronDown className="w-5 h-5" /> : <ChevronRight className="w-5 h-5" />}
                    </div>
                  </div>
                </div>

                {/* Drill-down for closed posts is also viewable */}
                {expandedPostId === post.id && (
                  <div className="border-t border-border-neutral bg-surface-subtle/30 p-6 space-y-6">
                    {loadingBreakdown && (
                      <div className="text-center py-6 text-xs font-semibold text-muted-text">
                        Loading drill-down breakdown...
                      </div>
                    )}

                    {!loadingBreakdown && breakdown && (
                      <div className="space-y-6">
                        {/* Level 1: Locations */}
                        <div className="space-y-2">
                          <span className="text-xs font-bold text-on-surface">Level 1: Locations</span>
                          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                            {breakdown.locations_breakdown.map((loc) => (
                              <button
                                key={loc.name}
                                onClick={() => {
                                  setSelectedLocation(loc.name);
                                  if (loc.colleges.length > 0) {
                                    setSelectedCollege(loc.colleges[0].name);
                                  }
                                }}
                                className={`p-3 rounded-xl border text-left transition-all ${
                                  selectedLocation === loc.name
                                    ? 'border-slate-700 bg-slate-100'
                                    : 'border-border-neutral bg-white hover:bg-surface-subtle'
                                }`}
                              >
                                <div className="flex items-center justify-between">
                                  <span className="font-bold text-sm text-on-surface">{loc.name}</span>
                                  <span className="px-2 py-0.5 rounded-full text-xs font-extrabold bg-slate-200 text-slate-800">
                                    {loc.available_count}
                                  </span>
                                </div>
                              </button>
                            ))}
                          </div>
                        </div>

                        {/* Level 2: Colleges */}
                        {selectedLocation && (
                          <div className="space-y-2 pt-2 border-t border-border-neutral/70">
                            <span className="text-xs font-bold text-on-surface">
                              Level 2: Colleges under Location "{selectedLocation}"
                            </span>
                            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                              {breakdown.locations_breakdown
                                .find((l) => l.name === selectedLocation)
                                ?.colleges.map((col) => (
                                  <button
                                    key={col.name}
                                    onClick={() => setSelectedCollege(col.name)}
                                    className={`p-3 rounded-xl border text-left transition-all ${
                                      selectedCollege === col.name
                                        ? 'border-slate-700 bg-slate-100'
                                        : 'border-border-neutral bg-white hover:bg-surface-subtle'
                                    }`}
                                  >
                                    <div className="flex items-center justify-between">
                                      <span className="font-bold text-xs text-on-surface">{col.name}</span>
                                      <span className="px-2 py-0.5 rounded-full text-[11px] font-extrabold bg-slate-200 text-slate-800">
                                        {col.available_count}
                                      </span>
                                    </div>
                                  </button>
                                ))}
                            </div>
                          </div>
                        )}

                        {/* Level 3: Candidates */}
                        {selectedLocation && selectedCollege && (
                          <div className="space-y-2 pt-2 border-t border-border-neutral/70">
                            <span className="text-xs font-bold text-on-surface">
                              Level 3: Confirmed Available Candidates ({selectedLocation} &bull; {selectedCollege})
                            </span>
                            {(() => {
                              const candidates =
                                breakdown.locations_breakdown
                                  .find((l) => l.name === selectedLocation)
                                  ?.colleges.find((c) => c.name === selectedCollege)?.candidates || [];

                              if (candidates.length === 0) {
                                return (
                                  <div className="p-4 bg-white rounded-xl border border-border-neutral text-xs text-muted-text text-center">
                                    No candidates chose this combination.
                                  </div>
                                );
                              }

                              return (
                                <div className="bg-white rounded-xl border border-border-neutral overflow-hidden">
                                  <table className="w-full text-left text-xs">
                                    <thead className="bg-surface-subtle border-b border-border-neutral text-muted-text uppercase font-semibold">
                                      <tr>
                                        <th className="p-3">Candidate Name</th>
                                        <th className="p-3">Email</th>
                                        <th className="p-3">Phone</th>
                                        <th className="p-3">Responded At</th>
                                      </tr>
                                    </thead>
                                    <tbody className="divide-y divide-border-neutral">
                                      {candidates.map((cand) => (
                                        <tr key={cand.id} className="hover:bg-surface-subtle/50">
                                          <td className="p-3 font-bold text-on-surface">{cand.name}</td>
                                          <td className="p-3 text-muted-text">{cand.email}</td>
                                          <td className="p-3 text-muted-text">{cand.phone || '—'}</td>
                                          <td className="p-3 text-muted-text">
                                            {cand.responded_at ? new Date(cand.responded_at).toLocaleString() : '—'}
                                          </td>
                                        </tr>
                                      ))}
                                    </tbody>
                                  </table>
                                </div>
                              );
                            })()}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
