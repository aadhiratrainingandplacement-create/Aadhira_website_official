import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useParams, useSearchParams, Link } from 'react-router-dom';
import {
  Sparkles,
  CheckCircle2,
  AlertCircle,
  Clock,
  Briefcase,
  User,
  ShieldCheck,
  Send,
  Loader2,
  ArrowRight,
  Info,
  Mic,
  MicOff,
  Square,
  RotateCcw,
  Volume2,
  FileText,
} from 'lucide-react';
import logoImg from '../assets/logo.png';
import { Button } from '../components/Button';
import {
  verifyInterviewToken,
  startInterviewSession,
  getInterviewSession,
  submitInterviewAnswer,
  submitInterviewAudioAnswer,
  type PublicInterviewVerifyResponse,
  type PublicInterviewSessionResponse,
  type PublicQuestionResponse,
} from '../services/api';

export const InterviewSession: React.FC = () => {
  const { token: urlParamToken } = useParams<{ token?: string }>();
  const [searchParams] = useSearchParams();
  const queryToken = searchParams.get('token') || searchParams.get('t') || '';
  const token = (urlParamToken || queryToken || '').trim();

  // Screen State: 'VERIFYING' | 'LANDING' | 'IN_PROGRESS' | 'COMPLETED' | 'ERROR'
  const [screen, setScreen] = useState<'VERIFYING' | 'LANDING' | 'IN_PROGRESS' | 'COMPLETED' | 'ERROR'>('VERIFYING');

  const [verifyData, setVerifyData] = useState<PublicInterviewVerifyResponse | null>(null);
  const [sessionData, setSessionData] = useState<PublicInterviewSessionResponse | null>(null);
  const [currentQuestion, setCurrentQuestion] = useState<PublicQuestionResponse | null>(null);

  // Input Mode: 'audio' (default) or 'text' (fallback)
  const [inputMode, setInputMode] = useState<'audio' | 'text'>('audio');
  const [answerText, setAnswerText] = useState<string>('');

  // Audio Recording State
  const [isRecording, setIsRecording] = useState<boolean>(false);
  const [recordingDuration, setRecordingDuration] = useState<number>(0);
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const audioUrlRef = useRef<string | null>(null);
  const [audioMimeType, setAudioMimeType] = useState<string>('audio/webm');
  const [micError, setMicError] = useState<string | null>(null);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const recordingTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const [isStarting, setIsStarting] = useState<boolean>(false);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [submittingSeconds, setSubmittingSeconds] = useState<number>(0);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Question Timer
  const [elapsedSeconds, setElapsedSeconds] = useState<number>(0);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const resetAudioState = useCallback(() => {
    if (audioUrlRef.current) {
      URL.revokeObjectURL(audioUrlRef.current);
      audioUrlRef.current = null;
    }
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((track) => track.stop());
      mediaStreamRef.current = null;
    }
    if (recordingTimerRef.current) {
      clearInterval(recordingTimerRef.current);
      recordingTimerRef.current = null;
    }
    setIsRecording(false);
    setRecordingDuration(0);
    setAudioBlob(null);
    setAudioUrl(null);
    setMicError(null);
    audioChunksRef.current = [];
    setAnswerText('');
  }, []);

  // Initialize verification on mount
  useEffect(() => {
    if (!token) {
      setErrorMessage('No interview authorization token provided.');
      setScreen('ERROR');
      return;
    }

    let isMounted = true;
    setScreen('VERIFYING');
    setErrorMessage(null);

    verifyInterviewToken(token)
      .then((data) => {
        if (!isMounted) return;
        setVerifyData(data);

        if (data.is_expired) {
          setErrorMessage('This interview link has expired. Please contact Aadhira coordinators if you require assistance.');
          setScreen('ERROR');
        } else if (data.interview_status === 'COMPLETED') {
          setScreen('COMPLETED');
        } else if (
          data.interview_status === 'STARTED' ||
          data.interview_status === 'IN_PROGRESS' ||
          data.interview_status === 'TOPIC_EXPLANATION'
        ) {
          // Resume active session directly
          getInterviewSession(token)
            .then((sess) => {
              if (!isMounted) return;
              setSessionData(sess);
              setCurrentQuestion(sess.current_question || null);
              setScreen('IN_PROGRESS');
            })
            .catch(() => {
              setScreen('LANDING');
            });
        } else {
          setScreen('LANDING');
        }
      })
      .catch((err) => {
        if (!isMounted) return;
        setErrorMessage(err.message || 'Invalid or unrecognized interview token.');
        setScreen('ERROR');
      });

    return () => {
      isMounted = false;
    };
  }, [token]);

  // Cleanup audio tracks and timer on unmount
  useEffect(() => {
    return () => {
      if (mediaStreamRef.current) {
        mediaStreamRef.current.getTracks().forEach((track) => track.stop());
      }
      if (recordingTimerRef.current) {
        clearInterval(recordingTimerRef.current);
      }
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
      if (audioUrlRef.current) {
        URL.revokeObjectURL(audioUrlRef.current);
        audioUrlRef.current = null;
      }
    };
  }, []);

  // Question timer effect & audio reset when question changes
  useEffect(() => {
    if (screen === 'IN_PROGRESS') {
      setElapsedSeconds(0);
      timerRef.current = setInterval(() => {
        setElapsedSeconds((prev) => prev + 1);
      }, 1000);

      // Reset audio recording state for the new question
      resetAudioState();
    } else {
      if (timerRef.current) clearInterval(timerRef.current);
    }

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [screen, currentQuestion?.question_id, resetAudioState]);

  // Track elapsed submission duration to inform candidate during long evaluations
  useEffect(() => {
    let subTimer: ReturnType<typeof setInterval> | null = null;
    if (isSubmitting) {
      setSubmittingSeconds(0);
      subTimer = setInterval(() => {
        setSubmittingSeconds((prev) => prev + 1);
      }, 1000);
    } else {
      setSubmittingSeconds(0);
    }
    return () => {
      if (subTimer) clearInterval(subTimer);
    };
  }, [isSubmitting]);

  const getSupportedMimeType = (): string => {
    if (typeof MediaRecorder === 'undefined') return 'audio/webm';
    const types = [
      'audio/webm;codecs=opus',
      'audio/webm',
      'audio/mp4',
      'audio/ogg;codecs=opus',
      'audio/ogg',
      'audio/wav',
    ];
    for (const t of types) {
      if (MediaRecorder.isTypeSupported(t)) {
        return t;
      }
    }
    return 'audio/webm';
  };

  const startRecording = async () => {
    resetAudioState();
    setMicError(null);
    setErrorMessage(null);

    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        throw new Error('Audio recording is not supported in this browser. Please use text mode or a modern browser.');
      }

      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });

      mediaStreamRef.current = stream;
      const mime = getSupportedMimeType();
      setAudioMimeType(mime);

      let recorder: MediaRecorder;
      try {
        recorder = new MediaRecorder(stream, { mimeType: mime });
      } catch {
        // Fallback without explicit mimeType
        recorder = new MediaRecorder(stream);
      }

      mediaRecorderRef.current = recorder;
      audioChunksRef.current = [];

      recorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) {
          audioChunksRef.current.push(e.data);
        }
      };

      recorder.onstop = () => {
        const finalBlob = new Blob(audioChunksRef.current, {
          type: recorder.mimeType || mime || 'audio/webm',
        });
        setAudioBlob(finalBlob);
        const url = URL.createObjectURL(finalBlob);
        if (audioUrlRef.current) {
          URL.revokeObjectURL(audioUrlRef.current);
        }
        audioUrlRef.current = url;
        setAudioUrl(url);

        // Stop media stream tracks
        if (mediaStreamRef.current) {
          mediaStreamRef.current.getTracks().forEach((track) => track.stop());
          mediaStreamRef.current = null;
        }
      };

      recorder.start(250); // Slice every 250ms
      setIsRecording(true);
      setRecordingDuration(0);

      recordingTimerRef.current = setInterval(() => {
        setRecordingDuration((prev) => prev + 1);
      }, 1000);
    } catch (err: unknown) {
      if (err instanceof Error) {
        setMicError(err.message || 'Microphone access was denied or not found.');
      } else {
        setMicError('Could not access microphone. Please check browser permissions.');
      }
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      try {
        mediaRecorderRef.current.stop();
      } catch {
        // ignore
      }
      setIsRecording(false);
      if (recordingTimerRef.current) {
        clearInterval(recordingTimerRef.current);
        recordingTimerRef.current = null;
      }
    }
  };

  const handleStartOrResume = async () => {
    if (!token || (verifyData && !verifyData.can_start)) return;
    setIsStarting(true);
    setErrorMessage(null);

    try {
      const sess = await startInterviewSession(token);
      setSessionData(sess);
      setCurrentQuestion(sess.current_question || null);
      setAnswerText('');

      if (sess.is_completed) {
        setScreen('COMPLETED');
      } else {
        setScreen('IN_PROGRESS');
      }
    } catch (err: unknown) {
      if (err instanceof Error) {
        setErrorMessage(err.message);
      } else {
        setErrorMessage('Failed to initiate interview session.');
      }
    } finally {
      setIsStarting(false);
    }
  };

  const handleSubmitAnswer = async () => {
    if (!token || !currentQuestion || isSubmitting) return;

    if (inputMode === 'audio') {
      if (!audioBlob) {
        setErrorMessage('Please record an audio response before submitting.');
        return;
      }
    } else {
      if (!answerText.trim()) {
        setErrorMessage('Please provide an answer before submitting.');
        return;
      }
    }

    setIsSubmitting(true);
    setErrorMessage(null);

    try {
      let res;
      if (inputMode === 'audio' && audioBlob) {
        // Extract extension from mimeType
        const ext = audioMimeType.includes('mp4')
          ? 'mp4'
          : audioMimeType.includes('ogg')
          ? 'ogg'
          : audioMimeType.includes('wav')
          ? 'wav'
          : 'webm';
        const filename = `q${currentQuestion.question_index}_answer.${ext}`;

        res = await submitInterviewAudioAnswer(
          token,
          currentQuestion.question_id,
          audioBlob,
          filename,
          recordingDuration || elapsedSeconds
        );
      } else {
        res = await submitInterviewAnswer(
          token,
          currentQuestion.question_id,
          answerText.trim(),
          elapsedSeconds
        );
      }

      if (res.is_completed) {
        setScreen('COMPLETED');
      } else if (res.next_question) {
        setCurrentQuestion(res.next_question);
        resetAudioState();
        if (sessionData) {
          setSessionData({
            ...sessionData,
            current_step: res.next_question_index || (sessionData.current_step + 1),
            interview_status: res.interview_status,
            answers_submitted: sessionData.answers_submitted + 1,
            current_question: res.next_question,
          });
        }
      }
    } catch (err: unknown) {
      if (err instanceof Error) {
        setErrorMessage(err.message);
      } else {
        setErrorMessage('Failed to submit answer.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const formatTimer = (seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <div className="min-h-[88vh] bg-surface-subtle py-10 px-4 sm:px-6 lg:px-8 flex flex-col justify-center items-center">
      {/* Brand Header */}
      <div className="mb-6 text-center flex flex-col items-center">
        <Link to="/" className="inline-flex items-center gap-3 group mb-2 focus:outline-none">
          <img
            src={logoImg}
            alt="Aadhira Logo"
            className="h-11 w-11 rounded-full object-contain bg-white p-0.5 shadow-sm border border-brand-teal/20"
          />
          <div className="text-left">
            <span className="font-display font-extrabold text-xl leading-tight tracking-wide text-brand-dark group-hover:text-brand-forest transition-colors block">
              AADHIRA
            </span>
            <span className="text-[10px] font-bold tracking-widest text-brand-forest uppercase block">
              AI Placement &amp; Training Assessment
            </span>
          </div>
        </Link>
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-surface-leaf border border-brand-leaf/40 text-[11px] font-bold text-brand-forest uppercase tracking-wider">
          <ShieldCheck className="w-3.5 h-3.5" />
          <span>Secure Candidate Interview Session</span>
        </div>
      </div>

      {/* Main Container */}
      <div className="w-full max-w-2xl bg-white border border-border-neutral rounded-2xl shadow-elevated overflow-hidden">
        {/* State 1: VERIFYING */}
        {screen === 'VERIFYING' && (
          <div className="p-16 text-center space-y-4">
            <Loader2 className="w-10 h-10 animate-spin text-brand-forest mx-auto" />
            <p className="text-sm font-semibold text-on-surface">
              Validating interview security token and eligibility...
            </p>
          </div>
        )}

        {/* State 2: ERROR / EXPIRED */}
        {screen === 'ERROR' && (
          <div className="p-8 text-center space-y-5">
            <div className="w-16 h-16 rounded-full bg-rose-50 border border-rose-200 text-rose-600 flex items-center justify-center mx-auto shadow-sm">
              <AlertCircle className="w-9 h-9" />
            </div>
            <div>
              <h3 className="text-xl font-display font-bold text-on-surface">
                Interview Link Issue
              </h3>
              <p className="text-sm text-rose-700 mt-2 max-w-md mx-auto leading-relaxed">
                {errorMessage || 'This interview link is no longer valid or recognized.'}
              </p>
            </div>
            <p className="text-xs text-muted-text max-w-sm mx-auto">
              Please contact Aadhira Placements &amp; Training if you require assistance with your opportunity schedule.
            </p>
            <div className="pt-4 border-t border-border-neutral">
              <Link to="/">
                <Button variant="outline" size="sm">
                  Return to Home
                </Button>
              </Link>
            </div>
          </div>
        )}

        {/* State 3: LANDING (Instructions & Profile Confirmation) */}
        {screen === 'LANDING' && verifyData && (
          <div className="p-8 space-y-6 animate-fade-in">
            <div className="text-center space-y-1">
              <span className="text-[11px] font-bold uppercase tracking-widest text-brand-forest">
                Aadhira AI Interview
              </span>
              <h2 className="text-2xl font-display font-extrabold text-brand-dark">
                Candidate Assessment Portal
              </h2>
            </div>

            {/* Candidate Identity Card */}
            <div className="bg-surface-leaf/40 border border-brand-leaf/30 rounded-xl p-5 text-xs grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div className="flex items-start gap-2.5">
                <User className="w-4 h-4 text-brand-forest mt-0.5 flex-shrink-0" />
                <div>
                  <span className="text-[10px] text-muted-text uppercase font-bold block">
                    Candidate Name
                  </span>
                  <span className="font-bold text-sm text-on-surface">{verifyData.candidate_name}</span>
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                <Briefcase className="w-4 h-4 text-brand-forest mt-0.5 flex-shrink-0" />
                <div>
                  <span className="text-[10px] text-muted-text uppercase font-bold block">
                    Assessment Domain
                  </span>
                  <span className="font-bold text-sm text-brand-forest">{verifyData.domain}</span>
                </div>
              </div>
            </div>

            {/* Assessment Instructions */}
            <div className="space-y-3 bg-surface-subtle border border-border-neutral rounded-xl p-5 text-xs text-on-surface">
              <span className="font-display font-bold text-sm text-on-surface flex items-center gap-2">
                <Info className="w-4 h-4 text-brand-forest" /> Interview Instructions
              </span>
              <ul className="space-y-2 text-muted-text leading-relaxed pl-1">
                <li className="flex items-start gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-brand-forest mt-1.5 flex-shrink-0" />
                  <span>
                    <strong>Audio Responses:</strong> Use your microphone to speak your answers clearly. Speech-to-Text transcribes and evaluates your explanation.
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-brand-forest mt-1.5 flex-shrink-0" />
                  <span>
                    You can listen to your recording and re-record before submitting each answer.
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-brand-forest mt-1.5 flex-shrink-0" />
                  <span>
                    Answer each question clearly, addressing foundational principles and practical reasoning.
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-brand-forest mt-1.5 flex-shrink-0" />
                  <span>Complete all 5 questions in sequence. Do not refresh unnecessarily.</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-brand-forest mt-1.5 flex-shrink-0" />
                  <span className="font-semibold text-on-surface">
                    The final question (Question 5) is a dedicated Topic Explanation lecture demonstration.
                  </span>
                </li>
              </ul>
            </div>

            {errorMessage && (
              <div className="p-3 bg-rose-50 text-rose-800 text-xs font-semibold rounded-lg border border-rose-200">
                {errorMessage}
              </div>
            )}

            {!verifyData.can_start ? (
              <div className="p-4 bg-amber-50 border border-amber-200 rounded-xl space-y-2 text-left">
                <div className="flex items-center gap-2 text-amber-800 font-semibold text-sm">
                  <AlertCircle className="w-5 h-5 flex-shrink-0 text-amber-600" />
                  <span>Availability Confirmation Required</span>
                </div>
                <p className="text-xs text-amber-700 leading-relaxed">
                  {verifyData.message ||
                    'You must confirm your availability for this project before starting the AI interview. Please check your invitation email.'}
                </p>
                <div className="pt-2">
                  <Link to="/">
                    <Button variant="outline" size="sm" className="text-xs">
                      Return to Home
                    </Button>
                  </Link>
                </div>
              </div>
            ) : (
              <div className="pt-2">
                <Button
                  variant="primary"
                  size="lg"
                  className="w-full justify-center text-sm font-bold shadow-md"
                  onClick={handleStartOrResume}
                  isLoading={isStarting}
                  rightIcon={<ArrowRight className="w-4 h-4" />}
                >
                  {verifyData.current_step > 0 ? 'Resume Interview' : 'Start Interview'}
                </Button>
              </div>
            )}
          </div>
        )}

        {/* State 4: IN_PROGRESS (Active Question & Answering) */}
        {screen === 'IN_PROGRESS' && currentQuestion && (
          <div className="p-6 sm:p-8 space-y-6 animate-fade-in">
            {/* Header: Step & Timer */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border-neutral pb-4">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-widest text-brand-forest block">
                  Aadhira AI Interview
                </span>
                <h3 className="text-lg font-display font-extrabold text-on-surface">
                  Question {currentQuestion.question_index} of {sessionData?.total_steps || 5}
                </h3>
              </div>

              <div className="flex items-center space-x-3">
                {/* Progress Indicators (Dots) */}
                <div className="flex items-center space-x-1.5">
                  {[1, 2, 3, 4, 5].map((stepNum) => (
                    <span
                      key={stepNum}
                      className={`w-2.5 h-2.5 rounded-full transition-all ${
                        stepNum < currentQuestion.question_index
                          ? 'bg-brand-forest'
                          : stepNum === currentQuestion.question_index
                          ? 'bg-brand-leaf ring-2 ring-brand-forest'
                          : 'bg-border-neutral'
                      }`}
                      title={`Question ${stepNum}`}
                    />
                  ))}
                </div>

                {/* Question Timer */}
                <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-surface-subtle rounded-lg border border-border-neutral font-mono text-xs font-bold text-on-surface">
                  <Clock className="w-3.5 h-3.5 text-brand-forest" />
                  <span>{formatTimer(elapsedSeconds)}</span>
                </div>
              </div>
            </div>

            {/* Category / Topic Explanation Banner */}
            {currentQuestion.is_final_topic ? (
              <div className="p-4 bg-amber-500/10 border-2 border-amber-500/40 rounded-xl space-y-1">
                <div className="flex items-center gap-1.5 text-amber-900 font-display font-extrabold text-xs uppercase tracking-wider">
                  <Sparkles className="w-4 h-4 text-amber-600" />
                  <span>FINAL QUESTION — TOPIC EXPLANATION</span>
                </div>
                <p className="text-[11px] text-amber-950/80 leading-relaxed">
                  Demonstrate your instructional and teaching mastery. Explain the concept clearly as if delivering a live lecture to college students.
                </p>
              </div>
            ) : (
              <div className="inline-block px-2.5 py-1 rounded-md text-[10px] font-bold uppercase tracking-wider bg-surface-leaf text-brand-forest border border-brand-leaf/40">
                Category: {currentQuestion.category}
              </div>
            )}

            {/* Question Text Box */}
            <div className="p-5 bg-surface-leaf/30 border border-brand-leaf/30 rounded-xl shadow-subtle">
              <p className="text-base sm:text-lg font-display font-bold text-on-surface leading-snug">
                &ldquo;{currentQuestion.question_text}&rdquo;
              </p>
            </div>

            {/* Mode Selector Toggle (Audio vs Text) */}
            <div className="flex items-center justify-between border-b border-border-neutral pb-2">
              <span className="text-xs font-bold uppercase tracking-wider text-muted-text">
                Your Answer ({inputMode === 'audio' ? 'Voice Recording' : 'Written Text'})
              </span>
              <div className="flex items-center space-x-1">
                <button
                  type="button"
                  onClick={() => setInputMode('audio')}
                  disabled={isRecording || isSubmitting}
                  className={`px-2.5 py-1 text-xs font-bold rounded-lg transition-colors flex items-center gap-1 ${
                    inputMode === 'audio'
                      ? 'bg-brand-forest text-white shadow-sm'
                      : 'text-muted-text hover:text-on-surface hover:bg-surface-subtle'
                  }`}
                >
                  <Mic className="w-3.5 h-3.5" />
                  <span>Audio Mode</span>
                </button>
                <button
                  type="button"
                  onClick={() => setInputMode('text')}
                  disabled={isRecording || isSubmitting}
                  className={`px-2.5 py-1 text-xs font-bold rounded-lg transition-colors flex items-center gap-1 ${
                    inputMode === 'text'
                      ? 'bg-brand-forest text-white shadow-sm'
                      : 'text-muted-text hover:text-on-surface hover:bg-surface-subtle'
                  }`}
                >
                  <FileText className="w-3.5 h-3.5" />
                  <span>Text Mode</span>
                </button>
              </div>
            </div>

            {/* Audio Mode Recording Component */}
            {inputMode === 'audio' ? (
              <div className="bg-surface-subtle border border-border-neutral rounded-xl p-6 space-y-4 text-center">
                {micError && (
                  <div className="p-3 bg-rose-50 text-rose-800 text-xs font-semibold rounded-lg border border-rose-200 flex items-center gap-2 text-left">
                    <MicOff className="w-4 h-4 text-rose-600 flex-shrink-0" />
                    <span>{micError}</span>
                  </div>
                )}

                {/* State A: Idle (No recording yet) */}
                {!isRecording && !audioUrl && (
                  <div className="py-6 space-y-4">
                    <button
                      type="button"
                      onClick={startRecording}
                      disabled={isSubmitting}
                      className="w-20 h-20 rounded-full bg-brand-forest hover:bg-brand-dark text-white flex items-center justify-center mx-auto shadow-lg hover:shadow-xl hover:scale-105 active:scale-95 transition-all focus:outline-none focus:ring-4 focus:ring-brand-leaf/40"
                      title="Start Recording"
                    >
                      <Mic className="w-9 h-9" />
                    </button>
                    <div>
                      <p className="text-sm font-bold text-on-surface">Click to Start Recording</p>
                      <p className="text-xs text-muted-text mt-0.5">
                        Speak clearly into your microphone to record your answer
                      </p>
                    </div>
                  </div>
                )}

                {/* State B: Actively Recording */}
                {isRecording && (
                  <div className="py-6 space-y-4 animate-fade-in">
                    <div className="relative w-20 h-20 rounded-full bg-rose-600 text-white flex items-center justify-center mx-auto shadow-lg shadow-rose-200 animate-pulse">
                      <div className="w-4 h-4 bg-white rounded-sm" />
                    </div>

                    <div className="space-y-1">
                      <div className="inline-flex items-center gap-2 px-3 py-1 bg-rose-50 border border-rose-200 text-rose-700 rounded-full font-mono text-sm font-bold">
                        <span className="w-2.5 h-2.5 rounded-full bg-rose-600 animate-ping" />
                        <span>Recording: {formatTimer(recordingDuration)}</span>
                      </div>
                      <p className="text-xs text-muted-text">
                        Speak your structured response and pedagogical reasoning...
                      </p>
                    </div>

                    <div>
                      <Button
                        type="button"
                        variant="secondary"
                        size="md"
                        onClick={stopRecording}
                        leftIcon={<Square className="w-4 h-4 fill-current text-rose-600" />}
                        className="font-bold border-rose-300 text-rose-700 hover:bg-rose-50"
                      >
                        Stop Recording
                      </Button>
                    </div>
                  </div>
                )}

                {/* State C: Recording Complete / Playback Preview */}
                {!isRecording && audioUrl && (
                  <div className="py-4 space-y-4 animate-fade-in">
                    <div className="flex items-center justify-center gap-2 text-brand-forest font-bold text-xs uppercase tracking-wider">
                      <Volume2 className="w-4 h-4" />
                      <span>Recording Preview ({formatTimer(recordingDuration)})</span>
                    </div>

                    {/* HTML Audio Player */}
                    <div className="max-w-md mx-auto bg-white p-2 rounded-xl border border-border-neutral shadow-sm">
                      <audio controls src={audioUrl} className="w-full h-10 focus:outline-none" />
                    </div>

                    <div className="flex items-center justify-center gap-3 pt-1">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={resetAudioState}
                        disabled={isSubmitting}
                        leftIcon={<RotateCcw className="w-3.5 h-3.5" />}
                        className="text-xs font-semibold"
                      >
                        Re-record Answer
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              /* Text Mode Fallback */
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="block text-xs font-bold uppercase tracking-wider text-muted-text">
                    Enter Your Response
                  </label>
                  <span className="text-[11px] font-mono text-muted-text">
                    {answerText.length} characters ({answerText.trim() ? answerText.trim().split(/\s+/).length : 0} words)
                  </span>
                </div>
                <textarea
                  rows={6}
                  value={answerText}
                  onChange={(e) => setAnswerText(e.target.value)}
                  placeholder="Type your structured explanation, technical reasoning, and pedagogy here..."
                  className="w-full p-4 text-sm rounded-xl border border-border-neutral bg-surface-subtle text-on-surface placeholder:text-muted-text focus:outline-none focus:bg-white focus:border-brand-forest focus:ring-1 focus:ring-brand-forest leading-relaxed shadow-inner"
                />
              </div>
            )}

            {/* AI Generation / Transcription State Banner */}
            {isSubmitting && (
              <div className="p-3.5 bg-surface-leaf/70 border border-brand-leaf/40 rounded-xl flex items-center justify-center gap-2.5 text-xs font-semibold text-brand-forest animate-pulse">
                <Loader2 className="w-4 h-4 animate-spin text-brand-forest flex-shrink-0" />
                <span>
                  {submittingSeconds >= 12
                    ? 'Still evaluating your answer — this may take a bit longer than usual...'
                    : inputMode === 'audio'
                    ? 'AI is transcribing and evaluating your answer...'
                    : 'AI Interviewer is preparing your next question...'}
                </span>
              </div>
            )}

            {/* Error Message with Retry */}
            {errorMessage && !isSubmitting && (
              <div className="p-4 bg-rose-50 text-rose-800 text-xs font-semibold rounded-xl border border-rose-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-subtle">
                <div className="flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 flex-shrink-0 text-rose-600" />
                  <span>{errorMessage || 'Unable to process your answer.'}</span>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleSubmitAnswer}
                  className="self-end sm:self-auto border-rose-300 text-rose-700 hover:bg-rose-100/60 font-bold"
                >
                  Try Again
                </Button>
              </div>
            )}

            {/* Action Submit Button */}
            <div className="pt-2 flex justify-end">
              <Button
                variant="primary"
                size="md"
                onClick={handleSubmitAnswer}
                isLoading={isSubmitting}
                disabled={
                  isSubmitting ||
                  isRecording ||
                  (inputMode === 'audio' ? !audioBlob : !answerText.trim())
                }
                rightIcon={<Send className="w-4 h-4" />}
                className="font-bold shadow-md min-w-[180px]"
              >
                {currentQuestion.is_final_topic ? 'Submit Final Answer' : 'Submit Answer'}
              </Button>
            </div>
          </div>
        )}

        {/* State 5: COMPLETED */}
        {screen === 'COMPLETED' && (
          <div className="p-10 text-center space-y-6 animate-fade-in">
            <div className="w-16 h-16 rounded-full bg-emerald-50 border-2 border-emerald-500 text-emerald-600 flex items-center justify-center mx-auto shadow-md">
              <CheckCircle2 className="w-10 h-10" />
            </div>

            <div className="space-y-2">
              <span className="text-xs font-bold uppercase tracking-widest text-brand-forest block">
                Aadhira AI Interview
              </span>
              <h2 className="text-2xl font-display font-extrabold text-brand-dark">
                Interview Completed
              </h2>
              <p className="text-sm font-semibold text-on-surface">
                Thank you, <span className="text-brand-forest font-bold">{verifyData?.candidate_name || 'Candidate'}</span>.
              </p>
            </div>

            <div className="bg-surface-leaf/40 border border-brand-leaf/30 rounded-xl p-5 text-xs text-on-surface max-w-md mx-auto space-y-2 text-left">
              <p className="font-semibold text-brand-dark">
                Your interview has been submitted successfully.
              </p>
              <p className="text-muted-text leading-relaxed">
                Your responses and speech recordings have been securely saved and evaluated by our AI assessment pipeline. You will receive further updates regarding institutional project deployment.
              </p>
            </div>

            <div className="pt-2">
              <Link to="/">
                <Button variant="primary" size="md">
                  Back to Aadhira Portal
                </Button>
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
export default InterviewSession;
