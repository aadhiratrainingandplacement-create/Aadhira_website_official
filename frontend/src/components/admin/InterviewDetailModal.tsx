import React, { useState, useEffect } from 'react';
import {
  X,
  Clock,
  AlertCircle,
  Loader2,
  Sparkles,
  Award,
  CheckCircle,
  Play,
  Volume2,
  FileText,
  ThumbsUp,
  Target,
} from 'lucide-react';
import { StatusBadge } from './StatusBadge';
import { Button } from '../Button';
import {
  adminApi,
  getStoredToken,
  type AdminInterviewDetailResponse,
} from '../../services/adminApi';

interface InterviewDetailModalProps {
  interviewId: number | null;
  onClose: () => void;
}

const AdminAudioPlayer: React.FC<{
  interviewId: number;
  questionId: number;
  durationSeconds?: number | null;
  mimeType?: string | null;
}> = ({ interviewId, questionId, durationSeconds, mimeType }) => {
  const [audioSrc, setAudioSrc] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const loadAudio = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const token = getStoredToken();
      const headers: Record<string, string> = {};
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }

      const res = await fetch(
        `/api/admin/interviews/${interviewId}/answers/${questionId}/audio`,
        { headers }
      );

      if (!res.ok) {
        throw new Error('Failed to load audio stream');
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      setAudioSrc(url);
    } catch {
      setError('Audio stream unavailable');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    return () => {
      if (audioSrc) URL.revokeObjectURL(audioSrc);
    };
  }, [audioSrc]);

  if (error) {
    return (
      <span className="text-xs text-rose-600 font-semibold flex items-center gap-1">
        <AlertCircle className="w-3.5 h-3.5" /> {error}
      </span>
    );
  }

  if (!audioSrc) {
    return (
      <Button
        variant="outline"
        size="sm"
        onClick={loadAudio}
        isLoading={isLoading}
        leftIcon={<Play className="w-3.5 h-3.5 text-brand-forest" />}
        className="text-xs font-semibold py-1 px-2.5 h-7"
      >
        {isLoading ? 'Loading Audio...' : 'Play Audio Recording'}
      </Button>
    );
  }

  return (
    <div className="flex items-center gap-2 bg-surface-subtle p-1.5 rounded-lg border border-border-neutral">
      <Volume2 className="w-4 h-4 text-brand-forest flex-shrink-0 ml-1" />
      <audio controls src={audioSrc} autoPlay className="h-7 w-56 focus:outline-none" />
      {durationSeconds ? (
        <span className="text-[11px] font-mono text-muted-text mr-1">{durationSeconds}s</span>
      ) : null}
      {mimeType ? (
        <span className="text-[10px] font-mono text-muted-text px-1 bg-white rounded border border-border-neutral">
          {mimeType.split(';')[0]}
        </span>
      ) : null}
    </div>
  );
};

export const InterviewDetailModal: React.FC<InterviewDetailModalProps> = ({
  interviewId,
  onClose,
}) => {
  const [detail, setDetail] = useState<AdminInterviewDetailResponse | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!interviewId) return;

    let isMounted = true;
    setIsLoading(true);
    setErrorMessage(null);

    adminApi
      .getInterviewDetail(interviewId)
      .then((data) => {
        if (!isMounted) return;
        setDetail(data);
      })
      .catch((err) => {
        if (!isMounted) return;
        setErrorMessage(err.message || 'Failed to fetch interview details.');
      })
      .finally(() => {
        if (isMounted) setIsLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [interviewId]);

  if (!interviewId) return null;

  const formatDateTime = (isoString?: string | null) => {
    if (!isoString) return '—';
    try {
      const d = new Date(isoString);
      return `${d.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      })} at ${d.toLocaleTimeString('en-US', {
        hour: '2-digit',
        minute: '2-digit',
      })}`;
    } catch {
      return isoString;
    }
  };

  const getStatusColorClass = (status?: string) => {
    switch ((status || '').toUpperCase()) {
      case 'COMPLETED':
        return 'bg-emerald-50 text-emerald-800 border-emerald-200';
      case 'PROCESSING':
        return 'bg-amber-50 text-amber-800 border-amber-200 animate-pulse';
      case 'FAILED':
        return 'bg-rose-50 text-rose-800 border-rose-200';
      default:
        return 'bg-slate-100 text-slate-700 border-slate-200';
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-brand-teal-dark/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6 animate-fade-in">
      <div className="bg-white border border-border-neutral rounded-2xl w-full max-w-4xl max-h-[92vh] flex flex-col shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="px-6 py-5 border-b border-border-neutral flex items-center justify-between bg-surface-subtle">
          <div>
            <div className="flex items-center gap-2.5 flex-wrap">
              <span className="font-mono font-bold text-base text-brand-forest">
                Interview Session #{interviewId}
              </span>
              {detail && <StatusBadge status={detail.interview_status} type="interview" />}
              {detail?.stt_status && (
                <span
                  className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full border ${getStatusColorClass(
                    detail.stt_status
                  )}`}
                >
                  STT: {detail.stt_status}
                </span>
              )}
              {detail?.evaluation_status && (
                <span
                  className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full border ${getStatusColorClass(
                    detail.evaluation_status
                  )}`}
                >
                  Eval: {detail.evaluation_status}
                </span>
              )}
            </div>
            <p className="text-xs text-muted-text mt-1">
              Created on {detail ? formatDateTime(detail.created_at) : '...'}
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-lg text-muted-text hover:text-on-surface hover:bg-surface-card transition-colors"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="flex-1 overflow-y-auto p-6 sm:p-8 space-y-6 bg-surface-subtle/40">
          {isLoading ? (
            <div className="py-16 text-center space-y-3">
              <Loader2 className="w-8 h-8 text-brand-forest animate-spin mx-auto" />
              <p className="text-muted-text text-sm font-medium">Loading interview details &amp; evaluation...</p>
            </div>
          ) : errorMessage ? (
            <div className="p-4 bg-rose-50 border border-rose-200 text-rose-800 rounded-xl text-sm flex items-center gap-2">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              <span>{errorMessage}</span>
            </div>
          ) : detail ? (
            <>
              {/* Candidate & Project Header Card */}
              <div className="bg-white border border-border-neutral rounded-xl p-5 shadow-subtle grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
                <div>
                  <span className="text-[10px] uppercase font-bold text-muted-text block">Candidate</span>
                  <span className="font-bold text-sm text-on-surface">{detail.candidate_name}</span>
                  <span className="text-muted-text block mt-0.5">{detail.candidate_email}</span>
                </div>
                <div>
                  <span className="text-[10px] uppercase font-bold text-muted-text block">Project / Domain</span>
                  <span className="font-semibold text-on-surface block">{detail.project_name || 'Technical Opportunity'}</span>
                  <span className="font-bold text-brand-forest mt-0.5 inline-block">{detail.domain}</span>
                </div>
                <div>
                  <span className="text-[10px] uppercase font-bold text-muted-text block">AI Provider Audit</span>
                  <div className="flex items-center gap-1.5 mt-0.5 flex-wrap">
                    <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-surface-leaf border border-brand-leaf/40 text-brand-forest uppercase">
                      {detail.ai_provider || 'mock'}
                    </span>
                    <span className="text-muted-text font-mono text-[11px]">
                      {detail.ai_model || 'deterministic'} ({detail.prompt_version || 'v1'})
                    </span>
                  </div>
                  <span className="text-muted-text text-[11px] block mt-1">
                    Completed: {formatDateTime(detail.completed_at)}
                  </span>
                </div>
              </div>

              {/* Overall Evaluation Score Card (Phase 5 Autoritative Rubric) */}
              {detail.overall_evaluation || detail.total_score !== null ? (
                <div className="bg-gradient-to-br from-white via-surface-leaf/30 to-surface-leaf/50 border-2 border-brand-leaf rounded-2xl p-6 shadow-md space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-brand-leaf/30 pb-4">
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 rounded-xl bg-brand-forest text-white flex items-center justify-center shadow-md">
                        <Award className="w-7 h-7" />
                      </div>
                      <div>
                        <span className="text-[10px] uppercase font-extrabold tracking-widest text-brand-forest block">
                          Authoritative AI Evaluation
                        </span>
                        <h3 className="text-lg font-display font-bold text-brand-dark">
                          Overall Assessment Score
                        </h3>
                      </div>
                    </div>

                    {/* Prominent Overall Score Badge */}
                    <div className="flex items-baseline gap-1 bg-white px-5 py-2.5 rounded-xl border border-brand-leaf/60 shadow-sm self-start sm:self-auto">
                      <span className="text-3xl font-display font-extrabold text-brand-forest">
                        {detail.overall_evaluation?.total_score ?? detail.total_score ?? '—'}
                      </span>
                      <span className="text-sm font-bold text-muted-text font-mono">/ 100</span>
                    </div>
                  </div>

                  {/* 100-Point Fixed Rubric Breakdown Badges */}
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2.5 text-center">
                    <div className="bg-white p-2.5 rounded-xl border border-border-neutral">
                      <span className="text-[10px] uppercase font-bold text-muted-text block">Technical</span>
                      <span className="text-base font-bold text-brand-forest font-mono">
                        {detail.overall_evaluation?.technical_knowledge ?? detail.technical_knowledge_score ?? '—'}
                      </span>
                      <span className="text-[10px] text-muted-text block font-mono">/ 25</span>
                    </div>
                    <div className="bg-white p-2.5 rounded-xl border border-border-neutral">
                      <span className="text-[10px] uppercase font-bold text-muted-text block">Accuracy</span>
                      <span className="text-base font-bold text-brand-forest font-mono">
                        {detail.overall_evaluation?.accuracy ?? detail.accuracy_score ?? '—'}
                      </span>
                      <span className="text-[10px] text-muted-text block font-mono">/ 15</span>
                    </div>
                    <div className="bg-white p-2.5 rounded-xl border border-border-neutral">
                      <span className="text-[10px] uppercase font-bold text-muted-text block">Problem Solv</span>
                      <span className="text-base font-bold text-brand-forest font-mono">
                        {detail.overall_evaluation?.problem_solving ?? detail.problem_solving_score ?? '—'}
                      </span>
                      <span className="text-[10px] text-muted-text block font-mono">/ 15</span>
                    </div>
                    <div className="bg-white p-2.5 rounded-xl border border-border-neutral">
                      <span className="text-[10px] uppercase font-bold text-muted-text block">Communication</span>
                      <span className="text-base font-bold text-brand-forest font-mono">
                        {detail.overall_evaluation?.communication ?? detail.communication_score ?? '—'}
                      </span>
                      <span className="text-[10px] text-muted-text block font-mono">/ 15</span>
                    </div>
                    <div className="bg-white p-2.5 rounded-xl border border-border-neutral">
                      <span className="text-[10px] uppercase font-bold text-muted-text block">Teaching</span>
                      <span className="text-base font-bold text-brand-forest font-mono">
                        {detail.overall_evaluation?.teaching_ability ?? detail.teaching_ability_score ?? '—'}
                      </span>
                      <span className="text-[10px] text-muted-text block font-mono">/ 15</span>
                    </div>
                    <div className="bg-white p-2.5 rounded-xl border border-border-neutral">
                      <span className="text-[10px] uppercase font-bold text-muted-text block">Topic Expl</span>
                      <span className="text-base font-bold text-brand-forest font-mono">
                        {detail.overall_evaluation?.topic_explanation ?? detail.topic_explanation_score ?? '—'}
                      </span>
                      <span className="text-[10px] text-muted-text block font-mono">/ 15</span>
                    </div>
                  </div>

                  {/* Summary & Qualitative Feedback */}
                  {detail.overall_evaluation?.evaluation_summary && (
                    <div className="bg-white p-4 rounded-xl border border-brand-leaf/30 text-xs text-on-surface leading-relaxed">
                      <span className="text-[10px] uppercase font-bold text-brand-forest block mb-1">
                        Executive Evaluation Summary
                      </span>
                      <p>{detail.overall_evaluation.evaluation_summary}</p>
                    </div>
                  )}

                  {/* Strengths & Improvements */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    {detail.overall_evaluation?.strengths && detail.overall_evaluation.strengths.length > 0 && (
                      <div className="bg-emerald-50/70 border border-emerald-200 rounded-xl p-3.5 space-y-1.5">
                        <span className="font-bold text-emerald-900 flex items-center gap-1.5 text-xs">
                          <ThumbsUp className="w-3.5 h-3.5 text-emerald-700" /> Key Strengths
                        </span>
                        <ul className="space-y-1 text-emerald-950">
                          {detail.overall_evaluation.strengths.map((str, idx) => (
                            <li key={idx} className="flex items-start gap-1.5">
                              <span className="text-emerald-600 font-bold">•</span>
                              <span>{str}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {detail.overall_evaluation?.improvements && detail.overall_evaluation.improvements.length > 0 && (
                      <div className="bg-amber-50/70 border border-amber-200 rounded-xl p-3.5 space-y-1.5">
                        <span className="font-bold text-amber-900 flex items-center gap-1.5 text-xs">
                          <Target className="w-3.5 h-3.5 text-amber-700" /> Areas for Improvement
                        </span>
                        <ul className="space-y-1 text-amber-950">
                          {detail.overall_evaluation.improvements.map((imp, idx) => (
                            <li key={idx} className="flex items-start gap-1.5">
                              <span className="text-amber-600 font-bold">•</span>
                              <span>{imp}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                <div className="p-4 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-900 font-semibold flex items-center gap-2">
                  <Clock className="w-4 h-4 text-amber-600 flex-shrink-0" />
                  <span>
                    Interview evaluation in progress. Aggregate score and rubric metrics are finalized upon completion of Question 5.
                  </span>
                </div>
              )}

              {/* Questions & Audio/Transcript/Evaluation List */}
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-muted-text">
                    Question Breakdown &amp; Answer Evaluation ({detail.questions.length} Questions)
                  </h4>
                </div>

                {detail.questions.map((q) => (
                  <div
                    key={q.question_id}
                    className={`bg-white border rounded-xl p-5 shadow-subtle space-y-4 ${
                      q.category === 'TOPIC_EXPLANATION'
                        ? 'border-amber-400 bg-amber-50/20'
                        : 'border-border-neutral'
                    }`}
                  >
                    {/* Question Header */}
                    <div className="flex items-center justify-between flex-wrap gap-2">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-mono text-xs font-bold text-brand-forest bg-surface-leaf px-2 py-0.5 rounded border border-brand-leaf/40">
                          Q{q.question_index}
                        </span>
                        <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-surface-subtle border border-border-neutral text-on-surface">
                          {q.category}
                        </span>
                        {q.difficulty && (
                          <span className="text-[10px] font-mono font-semibold px-1.5 py-0.5 rounded bg-slate-100 text-slate-700">
                            {q.difficulty}
                          </span>
                        )}
                        {q.category === 'TOPIC_EXPLANATION' && (
                          <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-amber-500 text-white flex items-center gap-1">
                            <Sparkles className="w-3 h-3" /> Final Topic Explanation
                          </span>
                        )}
                      </div>

                      {/* Question Answer Total Score (if evaluated) */}
                      {q.evaluation ? (
                        <div className="flex items-center gap-1 bg-surface-leaf px-2.5 py-1 rounded-lg border border-brand-leaf/50">
                          <span className="text-xs font-bold text-brand-forest">Score:</span>
                          <span className="font-mono font-extrabold text-sm text-brand-dark">
                            {q.evaluation.total_score}
                          </span>
                          <span className="font-mono text-[10px] text-muted-text">/ 100</span>
                        </div>
                      ) : null}
                    </div>

                    <p className="text-sm font-semibold text-on-surface leading-snug">
                      {q.question_text}
                    </p>

                    {q.expected_topics && q.expected_topics.length > 0 && (
                      <div className="flex items-center gap-1.5 flex-wrap text-[11px] text-muted-text">
                        <span className="font-bold text-[10px] uppercase tracking-wider">Expected:</span>
                        {q.expected_topics.map((top, idx) => (
                          <span
                            key={idx}
                            className="bg-surface-subtle px-2 py-0.5 rounded text-[10px] text-brand-dark border border-border-neutral"
                          >
                            {top}
                          </span>
                        ))}
                      </div>
                    )}

                    {/* Audio & Transcript Box */}
                    <div className="bg-surface-subtle border border-border-subtle rounded-xl p-4 space-y-3">
                      <div className="flex items-center justify-between flex-wrap gap-2">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-muted-text flex items-center gap-1.5">
                          <FileText className="w-3.5 h-3.5 text-brand-forest" /> Candidate Response
                        </span>

                        {/* Audio Player if recorded */}
                        {q.has_audio && (
                          <AdminAudioPlayer
                            interviewId={detail.id}
                            questionId={q.question_id}
                            durationSeconds={q.duration_seconds}
                            mimeType={q.audio_mime_type}
                          />
                        )}
                      </div>

                      {/* Speech Transcript or text answer */}
                      {q.transcript || q.answer_text ? (
                        <div className="text-xs text-on-surface leading-relaxed bg-white p-3 rounded-lg border border-border-neutral">
                          <p className="whitespace-pre-wrap">{q.transcript || q.answer_text}</p>
                          {q.transcript && (
                            <span className="text-[10px] font-mono text-muted-text mt-1.5 block">
                              Transcribed via Speech-to-Text ({q.transcript_status || 'COMPLETED'})
                            </span>
                          )}
                        </div>
                      ) : (
                        <p className="text-xs text-muted-text italic">
                          No answer submitted yet for this question.
                        </p>
                      )}
                    </div>

                    {/* Per-Question AI Evaluation Breakdown */}
                    {q.evaluation && (
                      <div className="bg-surface-leaf/30 border border-brand-leaf/40 rounded-xl p-4 space-y-3">
                        <div className="flex items-center justify-between flex-wrap gap-2">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-brand-forest flex items-center gap-1">
                            <CheckCircle className="w-3.5 h-3.5" /> AI Rubric Evaluation
                          </span>
                          <span className="text-[10px] font-mono text-muted-text">
                            {q.evaluation.evaluation_provider} ({q.evaluation.evaluation_model})
                          </span>
                        </div>

                        {/* Category Score Grid */}
                        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2 text-center text-xs">
                          <div className="bg-white p-2 rounded-lg border border-brand-leaf/20">
                            <span className="text-[9px] uppercase font-bold text-muted-text block">Technical</span>
                            <span className="font-mono font-bold text-brand-dark">
                              {q.evaluation.technical_knowledge}
                            </span>
                            <span className="text-[9px] text-muted-text font-mono">/25</span>
                          </div>
                          <div className="bg-white p-2 rounded-lg border border-brand-leaf/20">
                            <span className="text-[9px] uppercase font-bold text-muted-text block">Accuracy</span>
                            <span className="font-mono font-bold text-brand-dark">
                              {q.evaluation.accuracy}
                            </span>
                            <span className="text-[9px] text-muted-text font-mono">/15</span>
                          </div>
                          <div className="bg-white p-2 rounded-lg border border-brand-leaf/20">
                            <span className="text-[9px] uppercase font-bold text-muted-text block">Problem Solv</span>
                            <span className="font-mono font-bold text-brand-dark">
                              {q.evaluation.problem_solving}
                            </span>
                            <span className="text-[9px] text-muted-text font-mono">/15</span>
                          </div>
                          <div className="bg-white p-2 rounded-lg border border-brand-leaf/20">
                            <span className="text-[9px] uppercase font-bold text-muted-text block">Comm</span>
                            <span className="font-mono font-bold text-brand-dark">
                              {q.evaluation.communication}
                            </span>
                            <span className="text-[9px] text-muted-text font-mono">/15</span>
                          </div>
                          <div className="bg-white p-2 rounded-lg border border-brand-leaf/20">
                            <span className="text-[9px] uppercase font-bold text-muted-text block">Teaching</span>
                            <span className="font-mono font-bold text-brand-dark">
                              {q.evaluation.teaching_ability}
                            </span>
                            <span className="text-[9px] text-muted-text font-mono">/15</span>
                          </div>
                          <div className="bg-white p-2 rounded-lg border border-brand-leaf/20">
                            <span className="text-[9px] uppercase font-bold text-muted-text block">Topic Expl</span>
                            <span className="font-mono font-bold text-brand-dark">
                              {q.evaluation.topic_explanation}
                            </span>
                            <span className="text-[9px] text-muted-text font-mono">/15</span>
                          </div>
                        </div>

                        {/* Qualitative Feedback */}
                        {q.evaluation.feedback && (
                          <div className="text-xs text-on-surface bg-white p-3 rounded-lg border border-brand-leaf/20">
                            <span className="text-[10px] uppercase font-bold text-muted-text block mb-0.5">
                              Feedback &amp; Pedagogical Analysis
                            </span>
                            <p className="leading-relaxed">{q.evaluation.feedback}</p>
                          </div>
                        )}

                        {/* Strengths & Improvements */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                          {q.evaluation.strengths && q.evaluation.strengths.length > 0 && (
                            <div className="bg-emerald-50/60 p-2.5 rounded-lg border border-emerald-200/80">
                              <span className="text-[10px] font-bold text-emerald-900 block mb-1">
                                Strengths:
                              </span>
                              <ul className="space-y-0.5 text-emerald-950 text-[11px]">
                                {q.evaluation.strengths.map((s, i) => (
                                  <li key={i}>• {s}</li>
                                ))}
                              </ul>
                            </div>
                          )}

                          {q.evaluation.improvements && q.evaluation.improvements.length > 0 && (
                            <div className="bg-amber-50/60 p-2.5 rounded-lg border border-amber-200/80">
                              <span className="text-[10px] font-bold text-amber-900 block mb-1">
                                Areas for Improvement:
                              </span>
                              <ul className="space-y-0.5 text-amber-950 text-[11px]">
                                {q.evaluation.improvements.map((imp, i) => (
                                  <li key={i}>• {imp}</li>
                                ))}
                              </ul>
                            </div>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </>
          ) : null}
        </div>

        {/* Modal Footer */}
        <div className="px-6 py-4 bg-surface-subtle border-t border-border-neutral flex justify-end">
          <Button variant="outline" size="sm" onClick={onClose}>
            Close
          </Button>
        </div>
      </div>
    </div>
  );
};

