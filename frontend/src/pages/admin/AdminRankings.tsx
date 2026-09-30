import React, { useState, useEffect, useCallback } from 'react';
import {
  Award,
  Trophy,

  Search,
  Filter,
  Eye,
  ChevronLeft,
  ChevronRight,
  TrendingUp,
  Sparkles,
  BarChart2,
  CheckCircle,
  CheckCircle2,
  Clock,
  Briefcase,
  RotateCcw,
  UserCheck,
  UserX,
  XCircle,
} from 'lucide-react';
import { StatusBadge } from '../../components/admin/StatusBadge';
import { InterviewDetailModal } from '../../components/admin/InterviewDetailModal';
import { CandidateSelectionModal } from '../../components/admin/CandidateSelectionModal';
import { CandidateRejectionModal } from '../../components/admin/CandidateRejectionModal';
import {
  adminApi,
  type CandidateRankingItem,
  type CandidateRankingListResponse,
} from '../../services/adminApi';

export const AdminRankings: React.FC = () => {
  const [rankings, setRankings] = useState<CandidateRankingItem[]>([]);
  const [total, setTotal] = useState<number>(0);
  const [totalPages, setTotalPages] = useState<number>(1);
  const [totalEvaluated, setTotalEvaluated] = useState<number>(0);
  const [avgScore, setAvgScore] = useState<number | null>(null);
  const [highestScore, setHighestScore] = useState<number | null>(null);
  const [lowestScore, setLowestScore] = useState<number | null>(null);

  const [page, setPage] = useState<number>(1);
  const [pageSize] = useState<number>(15);

  // Filters
  const [search, setSearch] = useState<string>('');
  const [domainFilter, setDomainFilter] = useState<string>('all');
  const [availabilityFilter, setAvailabilityFilter] = useState<string>('all');
  const [onlyEvaluated, setOnlyEvaluated] = useState<boolean>(false);
  const [minScore, setMinScore] = useState<string>('');
  const [maxScore, setMaxScore] = useState<string>('');

  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [selectedInterviewId, setSelectedInterviewId] = useState<number | null>(null);
  const [candidateForSelection, setCandidateForSelection] = useState<CandidateRankingItem | null>(null);
  const [candidateForRejection, setCandidateForRejection] = useState<CandidateRankingItem | null>(null);


  const fetchRankings = useCallback(async () => {
    setIsLoading(true);
    try {
      const data: CandidateRankingListResponse = await adminApi.getRankings({
        page,
        pageSize,
        domain: domainFilter !== 'all' ? domainFilter : undefined,
        availabilityStatus: availabilityFilter !== 'all' ? availabilityFilter : undefined,
        search: search.trim() || undefined,
        onlyEvaluated: onlyEvaluated || undefined,
        minScore: minScore ? parseInt(minScore, 10) : undefined,
        maxScore: maxScore ? parseInt(maxScore, 10) : undefined,
      });

      setRankings(data.items);
      setTotal(data.total);
      setTotalPages(data.total_pages);
      setTotalEvaluated(data.total_evaluated);
      setAvgScore(data.average_score ?? null);
      setHighestScore(data.highest_score ?? null);
      setLowestScore(data.lowest_score ?? null);
    } catch {
      setRankings([]);
      setTotal(0);
      setTotalPages(1);
    } finally {
      setIsLoading(false);
    }
  }, [page, pageSize, domainFilter, availabilityFilter, search, onlyEvaluated, minScore, maxScore]);

  useEffect(() => {
    fetchRankings();
  }, [fetchRankings]);

  const handleResetFilters = () => {
    setSearch('');
    setDomainFilter('all');
    setAvailabilityFilter('all');
    setOnlyEvaluated(false);
    setMinScore('');
    setMaxScore('');
    setPage(1);
  };

  const formatDateTime = (isoString?: string | null) => {
    if (!isoString) return '—';
    try {
      const d = new Date(isoString);
      return `${d.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
      })} ${d.toLocaleTimeString('en-US', {
        hour: '2-digit',
        minute: '2-digit',
      })}`;
    } catch {
      return isoString;
    }
  };

  const getRankBadge = (rank?: number | null) => {
    if (rank === 1) {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-50 border border-amber-300 text-amber-900 font-extrabold text-xs shadow-xs">
          <Trophy className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
          <span>Rank 1</span>
        </span>
      );
    }
    if (rank === 2) {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-slate-100 border border-slate-300 text-slate-800 font-extrabold text-xs">
          <Award className="w-3.5 h-3.5 text-slate-400 fill-slate-400" />
          <span>Rank 2</span>
        </span>
      );
    }
    if (rank === 3) {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-100/70 border border-amber-600/30 text-amber-950 font-extrabold text-xs">
          <Award className="w-3.5 h-3.5 text-amber-700" />
          <span>Rank 3</span>
        </span>
      );
    }
    if (rank && rank > 3) {
      return (
        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-surface-subtle border border-border-neutral text-on-surface font-bold text-xs font-mono">
          Rank {rank}
        </span>
      );
    }
    return (
      <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] text-muted-text bg-surface-subtle font-mono">
        —
      </span>
    );
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full bg-surface-leaf border border-brand-leaf/40 text-brand-forest text-xs font-bold uppercase tracking-wider">
              Phase 6 Evaluation Intelligence
            </span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-display font-extrabold text-on-surface tracking-tight mt-1">
            Candidate Rankings &amp; Assessment Standings
          </h2>
          <p className="text-sm text-muted-text mt-1">
            Deterministic ranking derived from authoritative 100-point interview evaluations. Non-decisional overview for administrative review.
          </p>
        </div>
      </div>

      {/* Analytics Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1: Evaluated Count */}
        <div className="bg-white border border-border-neutral rounded-xl p-5 shadow-subtle flex items-center justify-between">
          <div>
            <span className="text-[11px] uppercase font-bold text-muted-text block">
              Evaluated Candidates
            </span>
            <span className="text-2xl font-display font-extrabold text-brand-dark mt-1 block">
              {totalEvaluated}
            </span>
            <span className="text-[11px] text-muted-text mt-0.5 block">
              of {total} total assessments
            </span>
          </div>
          <div className="w-12 h-12 rounded-xl bg-surface-leaf border border-brand-leaf/40 flex items-center justify-center text-brand-forest">
            <Trophy className="w-6 h-6" />
          </div>
        </div>

        {/* Card 2: Average Score */}
        <div className="bg-white border border-border-neutral rounded-xl p-5 shadow-subtle flex items-center justify-between">
          <div>
            <span className="text-[11px] uppercase font-bold text-muted-text block">
              Average Evaluation Score
            </span>
            <span className="text-2xl font-display font-extrabold text-brand-forest mt-1 block">
              {avgScore !== null ? `${avgScore}` : '—'}
              <span className="text-xs font-normal text-muted-text font-mono ml-1">/ 100</span>
            </span>
            <span className="text-[11px] text-muted-text mt-0.5 block">
              Across completed interviews
            </span>
          </div>
          <div className="w-12 h-12 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-700">
            <TrendingUp className="w-6 h-6" />
          </div>
        </div>

        {/* Card 3: Highest Score */}
        <div className="bg-white border border-border-neutral rounded-xl p-5 shadow-subtle flex items-center justify-between">
          <div>
            <span className="text-[11px] uppercase font-bold text-muted-text block">
              Top Standing Score
            </span>
            <span className="text-2xl font-display font-extrabold text-amber-600 mt-1 block">
              {highestScore !== null ? `${highestScore}` : '—'}
              <span className="text-xs font-normal text-muted-text font-mono ml-1">/ 100</span>
            </span>
            <span className="text-[11px] text-muted-text mt-0.5 block">
              Peak candidate achievement
            </span>
          </div>
          <div className="w-12 h-12 rounded-xl bg-amber-50 border border-amber-200 flex items-center justify-center text-amber-600">
            <Sparkles className="w-6 h-6" />
          </div>
        </div>

        {/* Card 4: Lowest Score */}
        <div className="bg-white border border-border-neutral rounded-xl p-5 shadow-subtle flex items-center justify-between">
          <div>
            <span className="text-[11px] uppercase font-bold text-muted-text block">
              Cohort Minimum Score
            </span>
            <span className="text-2xl font-display font-extrabold text-slate-700 mt-1 block">
              {lowestScore !== null ? `${lowestScore}` : '—'}
              <span className="text-xs font-normal text-muted-text font-mono ml-1">/ 100</span>
            </span>
            <span className="text-[11px] text-muted-text mt-0.5 block">
              Baseline evaluated mark
            </span>
          </div>
          <div className="w-12 h-12 rounded-xl bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-600">
            <BarChart2 className="w-6 h-6" />
          </div>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white border border-border-neutral rounded-xl p-4 shadow-subtle space-y-3">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          {/* Search Input */}
          <div className="relative flex-1 min-w-[240px]">
            <Search className="w-4 h-4 text-muted-text absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search by candidate name, email, or reference ID..."
              className="w-full pl-10 pr-4 py-2 text-xs rounded-lg border border-border-neutral bg-surface-subtle text-on-surface placeholder:text-muted-text focus:outline-none focus:bg-white focus:border-brand-forest focus:ring-1 focus:ring-brand-forest"
            />
          </div>

          {/* Controls */}
          <div className="flex flex-wrap items-center gap-2.5">
            {/* Domain Filter */}
            <div className="flex items-center space-x-1.5">
              <span className="text-[11px] font-bold uppercase tracking-wider text-muted-text flex items-center gap-1">
                <Filter className="w-3 h-3" /> Domain:
              </span>
              <select
                value={domainFilter}
                onChange={(e) => {
                  setDomainFilter(e.target.value);
                  setPage(1);
                }}
                className="px-2.5 py-1.5 text-xs rounded-lg border border-border-neutral bg-surface-subtle font-semibold text-on-surface focus:outline-none focus:bg-white focus:border-brand-forest"
              >
                <option value="all">All Domains</option>
                <option value="Artificial Intelligence">AI / ML</option>
                <option value="Python">Python</option>
                <option value="Java">Java Full Stack</option>
                <option value="React">React / Web</option>
                <option value="Cloud">Cloud / DevOps</option>
              </select>
            </div>

            {/* Availability Filter */}
            <div className="flex items-center space-x-1.5">
              <span className="text-[11px] font-bold uppercase tracking-wider text-muted-text">
                Availability:
              </span>
              <select
                value={availabilityFilter}
                onChange={(e) => {
                  setAvailabilityFilter(e.target.value);
                  setPage(1);
                }}
                className="px-2.5 py-1.5 text-xs rounded-lg border border-border-neutral bg-surface-subtle font-semibold text-on-surface focus:outline-none focus:bg-white focus:border-brand-forest"
              >
                <option value="all">All Availability</option>
                <option value="AVAILABLE">Available</option>
                <option value="NOT_AVAILABLE">Not Available</option>
                <option value="PENDING">Pending</option>
              </select>
            </div>

            {/* Evaluated Only Toggle */}
            <button
              type="button"
              onClick={() => {
                setOnlyEvaluated(!onlyEvaluated);
                setPage(1);
              }}
              className={`px-3 py-1.5 text-xs font-bold rounded-lg border transition-colors flex items-center gap-1.5 ${
                onlyEvaluated
                  ? 'bg-brand-forest text-white border-brand-forest shadow-xs'
                  : 'bg-surface-subtle text-muted-text border-border-neutral hover:text-on-surface'
              }`}
            >
              <CheckCircle className="w-3.5 h-3.5" />
              <span>Evaluated Only</span>
            </button>

            {/* Reset Button */}
            <button
              onClick={handleResetFilters}
              className="p-1.5 text-xs text-muted-text hover:text-on-surface hover:bg-surface-subtle rounded-lg border border-border-neutral transition-colors flex items-center gap-1"
              title="Reset Filters"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Reset</span>
            </button>
          </div>
        </div>

        {/* Score Threshold Filters */}
        <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-border-neutral/60 text-xs">
          <span className="text-[11px] font-bold uppercase tracking-wider text-muted-text">
            Score Threshold:
          </span>
          <div className="flex items-center space-x-2">
            <input
              type="number"
              min={0}
              max={100}
              placeholder="Min (e.g. 80)"
              value={minScore}
              onChange={(e) => {
                setMinScore(e.target.value);
                setPage(1);
              }}
              className="w-24 px-2.5 py-1 text-xs rounded-md border border-border-neutral bg-surface-subtle font-mono text-on-surface focus:outline-none focus:bg-white focus:border-brand-forest"
            />
            <span className="text-muted-text font-bold">to</span>
            <input
              type="number"
              min={0}
              max={100}
              placeholder="Max (e.g. 100)"
              value={maxScore}
              onChange={(e) => {
                setMaxScore(e.target.value);
                setPage(1);
              }}
              className="w-24 px-2.5 py-1 text-xs rounded-md border border-border-neutral bg-surface-subtle font-mono text-on-surface focus:outline-none focus:bg-white focus:border-brand-forest"
            />
          </div>

          <span className="text-[11px] text-muted-text italic">
            (Tie-breaker ordering: Score $\downarrow$ $\rightarrow$ Earlier Completion $\uparrow$ $\rightarrow$ ID $\uparrow$)
          </span>
        </div>
      </div>

      {/* Rankings Table View */}
      {isLoading ? (
        <div className="bg-white border border-border-neutral rounded-xl p-16 text-center shadow-subtle">
          <div className="inline-block w-8 h-8 border-3 border-brand-forest border-t-transparent rounded-full animate-spin mb-3" />
          <p className="text-muted-text text-sm font-medium">Calculating deterministic candidate rankings...</p>
        </div>
      ) : rankings.length === 0 ? (
        <div className="bg-white border border-border-neutral rounded-xl p-16 text-center shadow-subtle">
          <div className="w-14 h-14 rounded-full bg-surface-leaf border border-border-neutral flex items-center justify-center mx-auto mb-3 text-brand-forest">
            <Award className="w-7 h-7" />
          </div>
          <h3 className="text-base font-display font-bold text-on-surface">
            No ranked candidates found
          </h3>
          <p className="text-muted-text text-sm mt-1 max-w-sm mx-auto leading-relaxed">
            Candidates who have completed the 5-question AI interview and received structured rubric evaluations will appear in this leaderboard.
          </p>
        </div>
      ) : (
        <div className="bg-white border border-border-neutral rounded-xl overflow-hidden shadow-subtle">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-surface-subtle border-b border-border-neutral text-[11px] font-bold uppercase tracking-wider text-muted-text">
                  <th className="py-3.5 px-4 w-24">Standing</th>
                  <th className="py-3.5 px-4">Candidate</th>
                  <th className="py-3.5 px-4">Project / Domain</th>
                  <th className="py-3.5 px-4">Availability</th>
                  <th className="py-3.5 px-4">Evaluation</th>
                  <th className="py-3.5 px-4">Overall Score</th>
                  <th className="py-3.5 px-4">Rubric Breakdown</th>
                  <th className="py-3.5 px-4">Decision / Selection</th>
                  <th className="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-subtle text-sm">
                {rankings.map((r) => (
                  <tr
                    key={`${r.candidate_id}-${r.interview_id || 'no-int'}`}
                    className="hover:bg-surface-subtle/70 transition-colors group"
                  >
                    {/* Standing / Rank */}
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      {getRankBadge(r.rank)}
                    </td>

                    {/* Candidate Name & Info */}
                    <td className="py-3.5 px-4">
                      <div className="font-bold text-on-surface group-hover:text-brand-forest transition-colors">
                        {r.candidate_name}
                      </div>
                      <div className="text-xs text-muted-text">{r.candidate_email}</div>
                      <div className="flex items-center gap-1.5 mt-0.5">
                        <span className="font-mono text-[10px] text-muted-text px-1.5 py-0.2 rounded bg-surface-subtle border border-border-neutral">
                          {r.reference_id}
                        </span>
                        {r.has_audio && (
                          <span className="text-[10px] font-bold text-brand-forest bg-surface-leaf px-1.5 py-0.2 rounded border border-brand-leaf/30">
                            Audio
                          </span>
                        )}
                        {r.has_transcript && (
                          <span className="text-[10px] font-bold text-sky-800 bg-sky-50 px-1.5 py-0.2 rounded border border-sky-200">
                            STT
                          </span>
                        )}
                      </div>
                    </td>

                    {/* Project & Domain */}
                    <td className="py-3.5 px-4">
                      <div className="font-semibold text-on-surface max-w-[150px] truncate flex items-center gap-1">
                        <Briefcase className="w-3.5 h-3.5 text-muted-text flex-shrink-0" />
                        <span className="truncate">{r.project_name || 'Technical Opportunity'}</span>
                      </div>
                      <span className="inline-block px-1.5 py-0.2 rounded text-[10px] font-bold uppercase tracking-wider bg-surface-leaf text-brand-forest border border-brand-leaf/30 mt-0.5">
                        {r.domain}
                      </span>
                    </td>

                    {/* Availability */}
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      {r.availability_status ? (
                        <StatusBadge status={r.availability_status} type="availability" />
                      ) : (
                        <span className="text-muted-text text-xs">—</span>
                      )}
                    </td>

                    {/* Evaluation Status */}
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <span
                        className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full border ${
                          (r.evaluation_status || '').toUpperCase() === 'COMPLETED'
                            ? 'bg-emerald-50 text-emerald-800 border-emerald-200 font-bold'
                            : (r.evaluation_status || '').toUpperCase() === 'PROCESSING'
                            ? 'bg-amber-50 text-amber-800 border-amber-200 animate-pulse'
                            : (r.evaluation_status || '').toUpperCase() === 'FAILED'
                            ? 'bg-rose-50 text-rose-800 border-rose-200'
                            : 'bg-slate-100 text-slate-600 border-slate-200'
                        }`}
                      >
                        {r.evaluation_status || 'PENDING'}
                      </span>
                    </td>

                    {/* Overall Score */}
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      {r.overall_score !== null && r.overall_score !== undefined ? (
                        <div className="flex items-baseline gap-1 font-mono">
                          <span
                            className={`font-extrabold text-base ${
                              r.overall_score >= 85
                                ? 'text-brand-forest'
                                : r.overall_score >= 70
                                ? 'text-teal-700'
                                : 'text-amber-700'
                            }`}
                          >
                            {r.overall_score}
                          </span>
                          <span className="text-[11px] text-muted-text font-bold">/100</span>
                        </div>
                      ) : (
                        <span className="text-xs text-muted-text font-mono italic">
                          Not Evaluated
                        </span>
                      )}
                    </td>

                    {/* Rubric Breakdown Mini Grid */}
                    <td className="py-3.5 px-4">
                      {r.is_rankable ? (
                        <div className="flex items-center gap-1.5 flex-wrap text-[10px] font-mono text-muted-text max-w-[220px]">
                          <span title="Technical Knowledge (Max 25)" className="bg-surface-subtle px-1.5 py-0.5 rounded border border-border-neutral">
                            Tech: <strong className="text-on-surface">{r.technical_knowledge_score}</strong>/25
                          </span>
                          <span title="Accuracy (Max 15)" className="bg-surface-subtle px-1.5 py-0.5 rounded border border-border-neutral">
                            Acc: <strong className="text-on-surface">{r.accuracy_score}</strong>/15
                          </span>
                          <span title="Problem Solving (Max 15)" className="bg-surface-subtle px-1.5 py-0.5 rounded border border-border-neutral">
                            PS: <strong className="text-on-surface">{r.problem_solving_score}</strong>/15
                          </span>
                          <span title="Communication (Max 15)" className="bg-surface-subtle px-1.5 py-0.5 rounded border border-border-neutral">
                            Comm: <strong className="text-on-surface">{r.communication_score}</strong>/15
                          </span>
                          <span title="Teaching Ability (Max 15)" className="bg-surface-subtle px-1.5 py-0.5 rounded border border-border-neutral">
                            Teach: <strong className="text-on-surface">{r.teaching_ability_score}</strong>/15
                          </span>
                          <span title="Topic Explanation (Max 15)" className="bg-surface-subtle px-1.5 py-0.5 rounded border border-border-neutral">
                            Topic: <strong className="text-on-surface">{r.topic_explanation_score}</strong>/15
                          </span>
                        </div>
                      ) : (
                        <span className="text-xs text-muted-text italic">Evaluation Pending</span>
                      )}
                    </td>

                    {/* Decision / Selection Column */}
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      {r.is_selected ? (
                        <div className="flex flex-col">
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-50 border border-emerald-300 text-emerald-800 font-extrabold text-[11px] shadow-2xs">
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                            <span>SELECTED</span>
                          </span>
                          <div className="flex items-center gap-1 text-[10px] text-muted-text mt-0.5">
                            <Clock className="w-2.5 h-2.5 text-slate-400" />
                            <span>{formatDateTime(r.selected_at)}</span>
                            {r.selected_by && (
                              <span title={`Allocated by ${r.selected_by}`}>
                                &bull; {r.selected_by.split('@')[0]}
                              </span>
                            )}
                          </div>
                        </div>
                      ) : r.work_status === 'REJECTED' ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-rose-50 border border-rose-300 text-rose-800 font-extrabold text-[11px] shadow-2xs">
                          <XCircle className="w-3.5 h-3.5 text-rose-600" />
                          <span>REJECTED</span>
                        </span>
                      ) : (
                        <div className="flex items-center gap-1.5">
                          {r.is_eligible_for_selection ? (
                            <button
                              onClick={() => setCandidateForSelection(r)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold bg-brand-forest text-white hover:bg-brand-forest/90 transition-all shadow-xs cursor-pointer"
                              title="Select candidate and create project allocation"
                            >
                              <UserCheck className="w-3.5 h-3.5" />
                              <span>Select</span>
                            </button>
                          ) : (
                            <span
                              className="inline-block px-2 py-0.5 rounded text-[10px] font-bold text-slate-400 bg-surface-subtle border border-border-neutral cursor-help"
                              title={r.ineligibility_reasons?.join('; ') || 'Candidate not eligible for selection'}
                            >
                              Not Eligible
                            </span>
                          )}

                          <button
                            onClick={() => setCandidateForRejection(r)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold bg-rose-50 text-rose-700 hover:bg-rose-100 border border-rose-200 transition-all shadow-xs cursor-pointer"
                            title="Reject candidate and notify via email"
                          >
                            <UserX className="w-3.5 h-3.5" />
                            <span>Reject</span>
                          </button>
                        </div>
                      )}
                    </td>

                    {/* Action */}
                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      {r.interview_id ? (
                        <button
                          onClick={() => setSelectedInterviewId(r.interview_id!)}
                          className="inline-flex items-center space-x-1 px-2.5 py-1.5 rounded-lg text-xs font-bold text-brand-forest bg-surface-leaf hover:bg-brand-forest hover:text-white border border-border-neutral transition-all shadow-xs"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>Inspect</span>
                        </button>
                      ) : (
                        <span className="text-muted-text text-xs italic">No Session</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="p-4 border-t border-border-neutral bg-surface-subtle flex items-center justify-between">
              <p className="text-xs text-muted-text font-medium">
                Page {page} of {totalPages} ({total} candidate records)
              </p>
              <div className="flex items-center space-x-2">
                <button
                  disabled={page <= 1}
                  onClick={() => setPage(page - 1)}
                  className="p-2 rounded-lg border border-border-neutral bg-white text-on-surface hover:bg-surface-subtle disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  disabled={page >= totalPages}
                  onClick={() => setPage(page + 1)}
                  className="p-2 rounded-lg border border-border-neutral bg-white text-on-surface hover:bg-surface-subtle disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Inspection Modal (Reusing existing verified modal) */}
      {selectedInterviewId && (
        <InterviewDetailModal
          interviewId={selectedInterviewId}
          onClose={() => setSelectedInterviewId(null)}
        />
      )}

      {/* Selection & Allocation Confirmation Modal */}
      {candidateForSelection && (
        <CandidateSelectionModal
          candidate={candidateForSelection}
          onClose={() => setCandidateForSelection(null)}
          onSuccess={() => {
            fetchRankings();
          }}
        />
      )}

      {/* Candidate Rejection Confirmation Modal */}
      {candidateForRejection && (
        <CandidateRejectionModal
          candidate={candidateForRejection}
          onClose={() => setCandidateForRejection(null)}
          onSuccess={() => {
            setCandidateForRejection(null);
            fetchRankings();
          }}
        />
      )}
    </div>
  );
};
export default AdminRankings;

