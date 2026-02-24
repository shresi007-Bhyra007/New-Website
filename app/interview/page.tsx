"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import type { Question } from "../../types/interview";
import { useFaceDetection } from "../../lib/useFaceDetection";
import type { FaceAlert } from "../../lib/useFaceDetection";

// ─── Sample questions (with ideal answers for AI scoring) ───────
const SAMPLE_QUESTIONS: Question[] = [
  {
    questionText: "What is the difference between a marketing strategy and a marketing plan?",
    idealAnswer:
      "A marketing strategy defines the overall direction — the target audience, value proposition, and competitive positioning. A marketing plan is the tactical execution document that outlines specific campaigns, channels, timelines, and budgets to implement that strategy. Strategy is the 'why and what', the plan is the 'how and when'.",
    category: "technical",
    difficulty: "easy",
    timeLimit: 120
  },
  {
    questionText: "How would you measure the ROI of a brand awareness campaign?",
    idealAnswer:
      "Track metrics like brand recall surveys, share of voice, website direct traffic growth, branded search volume, social media reach and engagement, and earned media value. Compare pre- and post-campaign benchmarks. For digital, use attribution models and track assisted conversions. Acknowledge that brand awareness ROI is harder to measure than direct response but still quantifiable through leading indicators.",
    category: "technical",
    difficulty: "medium",
    timeLimit: 150
  },
  {
    questionText: "Tell us about a campaign you led that didn't go as planned. What did you learn?",
    idealAnswer:
      "A strong answer includes: taking ownership of what went wrong, identifying the root cause (wrong audience, poor timing, weak messaging, budget misallocation), specific actions taken to course-correct, measurable outcomes after adjustments, and key lessons applied to future campaigns. Shows self-awareness and data-driven decision making.",
    category: "behavioral",
    difficulty: "medium",
    timeLimit: 180
  },
  {
    questionText:
      "Your company is launching a new product in 6 weeks with a limited budget. Walk us through your go-to-market strategy.",
    idealAnswer:
      "Define the target audience and core value proposition first. Prioritize high-ROI channels — organic social, email marketing, PR outreach, and partnerships. Create a content calendar with pre-launch teasers, launch day push, and post-launch follow-up. Leverage existing customers for referrals and testimonials. Set clear KPIs (sign-ups, demo requests, first-week sales). Allocate budget to paid channels only where CAC is favorable.",
    category: "situational",
    difficulty: "hard",
    timeLimit: 180
  },
  {
    questionText: "How do you approach building and segmenting a target audience for a new market?",
    idealAnswer:
      "Start with market research — analyze competitors, industry reports, and customer interviews. Build buyer personas based on demographics, psychographics, pain points, and buying behavior. Segment by criteria like company size, industry, job role, or customer lifecycle stage. Validate segments with small test campaigns before scaling. Use data tools like Google Analytics, CRM data, and social listening to refine segments over time.",
    category: "technical",
    difficulty: "medium",
    timeLimit: 150
  }
];

// ─── Types ──────────────────────────────────────────────────────
interface TabSwitchEvent {
  timestamp: number;
  type: "left" | "returned";
}

interface QuestionScore {
  questionIndex: number;
  transcript: string;
  score: number;
  feedback: string;
  strengths: string;
  improvements: string;
}

type ProcessingStatus = "idle" | "transcribing" | "scoring" | "done" | "error";

// ─── Helpers ────────────────────────────────────────────────────
function getDifficultyColor(difficulty: string) {
  switch (difficulty) {
    case "easy":
      return "#22c55e";
    case "medium":
      return "#eab308";
    case "hard":
      return "#ef4444";
    default:
      return "#888";
  }
}

function getCategoryLabel(category: string) {
  switch (category) {
    case "technical":
      return "Technical";
    case "behavioral":
      return "Behavioral";
    case "situational":
      return "Situational";
    default:
      return category;
  }
}

function formatTime(seconds: number) {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}

function getScoreColor(score: number) {
  if (score >= 80) return "#22c55e";
  if (score >= 60) return "#eab308";
  if (score >= 40) return "#f97316";
  return "#ef4444";
}

// ─── Component ──────────────────────────────────────────────────
export default function InterviewPage() {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [started, setStarted] = useState(false);
  const [finished, setFinished] = useState(false);

  // Countdown timer
  const [timeLeft, setTimeLeft] = useState(SAMPLE_QUESTIONS[0].timeLimit);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Media streams
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const [isRecording, setIsRecording] = useState(false);
  const [cameraReady, setCameraReady] = useState(false);
  const [mediaError, setMediaError] = useState<string | null>(null);

  // Tab switch detection
  const [tabSwitches, setTabSwitches] = useState<TabSwitchEvent[]>([]);
  const [showTabWarning, setShowTabWarning] = useState(false);

  // Face detection
  const {
    alerts: faceAlerts,
    currentStatus: faceStatus,
    faceCount,
    isLookingAway,
    isModelLoaded: faceModelLoaded
  } = useFaceDetection({
    videoRef,
    enabled: started && !finished && cameraReady
  });

  // AI processing
  const recordingsRef = useRef<Map<number, Blob>>(new Map());
  const [processingStatus, setProcessingStatus] = useState<ProcessingStatus>("idle");
  const [processingQuestion, setProcessingQuestion] = useState(0);
  const [scores, setScores] = useState<QuestionScore[]>([]);
  const [processingError, setProcessingError] = useState<string | null>(null);
  const startTimeRef = useRef<Date>(new Date());

  const questions = SAMPLE_QUESTIONS;
  const current = questions[currentIndex];
  const totalQuestions = questions.length;

  // ── Start camera + mic ────────────────────────────────────────
  const startMedia = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: 320, height: 240, facingMode: "user" },
        audio: true
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
      setCameraReady(true);
      setMediaError(null);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Camera/mic access denied";
      setMediaError(message);
      setCameraReady(false);
    }
  }, []);

  // ── Stop all media ────────────────────────────────────────────
  const stopMedia = useCallback(() => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
      mediaRecorderRef.current.stop();
    }
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    setCameraReady(false);
    setIsRecording(false);
  }, []);

  // ── Start recording ───────────────────────────────────────────
  function startRecording() {
    if (!streamRef.current) return;
    chunksRef.current = [];
    const recorder = new MediaRecorder(streamRef.current, { mimeType: "video/webm" });
    recorder.ondataavailable = (e) => {
      if (e.data.size > 0) chunksRef.current.push(e.data);
    };
    recorder.onstop = () => {
      const blob = new Blob(chunksRef.current, { type: "video/webm" });
      recordingsRef.current.set(currentIndex, blob);
    };
    recorder.start();
    mediaRecorderRef.current = recorder;
    setIsRecording(true);
  }

  // ── Stop recording ────────────────────────────────────────────
  function stopRecording() {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
      mediaRecorderRef.current.stop();
    }
    setIsRecording(false);
  }

  // ── AI Pipeline: transcribe + score all recordings ────────────
  const processAllRecordings = useCallback(async () => {
    const recordings = recordingsRef.current;
    const results: QuestionScore[] = [];

    for (let i = 0; i < totalQuestions; i++) {
      const blob = recordings.get(i);
      const question = questions[i];

      if (!blob) {
        results.push({
          questionIndex: i,
          transcript: "(No recording)",
          score: 0,
          feedback: "No answer was recorded for this question.",
          strengths: "N/A",
          improvements: "Please record an answer next time."
        });
        continue;
      }

      try {
        // Step 1: Transcribe
        setProcessingQuestion(i);
        setProcessingStatus("transcribing");

        const formData = new FormData();
        formData.append("audio", blob, `question-${i}.webm`);

        const transcribeRes = await fetch("/api/transcribe", {
          method: "POST",
          body: formData
        });

        if (!transcribeRes.ok) {
          const err = await transcribeRes.json();
          throw new Error(err.error || "Transcription failed");
        }

        const { transcript } = await transcribeRes.json();

        // Step 2: Score
        setProcessingStatus("scoring");

        const scoreRes = await fetch("/api/score", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            questionText: question.questionText,
            idealAnswer: question.idealAnswer,
            candidateAnswer: transcript,
            category: question.category,
            difficulty: question.difficulty
          })
        });

        if (!scoreRes.ok) {
          const err = await scoreRes.json();
          throw new Error(err.error || "Scoring failed");
        }

        const scoreData = await scoreRes.json();

        results.push({
          questionIndex: i,
          transcript,
          score: scoreData.score,
          feedback: scoreData.feedback,
          strengths: scoreData.strengths,
          improvements: scoreData.improvements
        });
      } catch (err) {
        const message = err instanceof Error ? err.message : "Processing failed";
        results.push({
          questionIndex: i,
          transcript: "(Error)",
          score: 0,
          feedback: `Error: ${message}`,
          strengths: "N/A",
          improvements: "N/A"
        });
      }
    }

    setScores(results);

    // Step 3: Save results to MongoDB
    try {
      const tabSwitchFlags = tabSwitches
        .filter((e) => e.type === "left")
        .map((e) => ({
          timestamp: e.timestamp,
          type: "tab_switch" as const,
          details: `Tab switch at ${new Date(e.timestamp).toISOString()}`
        }));

      const faceFlags = faceAlerts.map((a) => ({
        timestamp: a.timestamp,
        type: a.type as "face_not_detected" | "multiple_faces",
        details: a.details
      }));

      const allCheatFlags = [...tabSwitchFlags, ...faceFlags];

      const overallScore =
        results.filter((r) => r.score > 0).length > 0
          ? Math.round(
              results.filter((r) => r.score > 0).reduce((sum, r) => sum + r.score, 0) /
                results.filter((r) => r.score > 0).length
            )
          : 0;

      await fetch("/api/results", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          interviewId: "sample-marketing-interview",
          candidateName: "Test Candidate",
          candidateEmail: "test@example.com",
          overallScore,
          questionResults: results.map((r) => ({
            questionIndex: r.questionIndex,
            transcript: r.transcript,
            score: r.score,
            feedback: `${r.feedback} Strengths: ${r.strengths} Improvements: ${r.improvements}`
          })),
          emotionData: [],
          cheatFlags: allCheatFlags,
          startedAt: startTimeRef.current,
          completedAt: new Date(),
          status: allCheatFlags.length > 3 ? "flagged" : "completed"
        })
      });
    } catch {
      console.error("Failed to save results to DB");
    }

    setProcessingStatus("done");
  }, [totalQuestions, questions, tabSwitches, faceAlerts]);

  // ── Countdown timer logic ─────────────────────────────────────
  useEffect(() => {
    if (!started || finished) return;

    setTimeLeft(current.timeLimit);

    timerRef.current = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timerRef.current!);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [started, finished, currentIndex, current.timeLimit]);

  // ── Tab switch detection ──────────────────────────────────────
  useEffect(() => {
    if (!started || finished) return;

    function handleVisibilityChange() {
      const now = Date.now();
      if (document.hidden) {
        setTabSwitches((prev) => [...prev, { timestamp: now, type: "left" }]);
        setShowTabWarning(true);
      } else {
        setTabSwitches((prev) => [...prev, { timestamp: now, type: "returned" }]);
        setTimeout(() => setShowTabWarning(false), 3000);
      }
    }

    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () => document.removeEventListener("visibilitychange", handleVisibilityChange);
  }, [started, finished]);

  // ── Start media when interview starts ─────────────────────────
  useEffect(() => {
    if (started && !finished) {
      startMedia();
      startTimeRef.current = new Date();
    }
    return () => {
      if (finished) stopMedia();
    };
  }, [started, finished, startMedia, stopMedia]);

  // ── Handlers ──────────────────────────────────────────────────
  function handleStart() {
    setStarted(true);
  }

  function handleNext() {
    if (isRecording) stopRecording();
    if (currentIndex < totalQuestions - 1) {
      setCurrentIndex((i) => i + 1);
    } else {
      stopMedia();
      setFinished(true);
      // Short delay to let final recording save, then process
      setTimeout(() => processAllRecordings(), 500);
    }
  }

  function handlePrev() {
    if (isRecording) stopRecording();
    if (currentIndex > 0) {
      setCurrentIndex((i) => i - 1);
    }
  }

  const timerUrgent = timeLeft <= 30;
  const timerExpired = timeLeft === 0;
  const tabSwitchCount = tabSwitches.filter((e) => e.type === "left").length;
  const hasRecording = recordingsRef.current.has(currentIndex);

  // ─── Pre-interview screen ────────────────────────────────────
  if (!started) {
    return (
      <div style={styles.container}>
        <div style={styles.card}>
          <h1 style={styles.title}>Marketing Executive Interview</h1>
          <p style={styles.subtitle}>AI-Powered Technical Assessment</p>

          <div style={styles.infoGrid}>
            <div style={styles.infoItem}>
              <span style={styles.infoLabel}>Questions</span>
              <span style={styles.infoValue}>{totalQuestions}</span>
            </div>
            <div style={styles.infoItem}>
              <span style={styles.infoLabel}>Duration</span>
              <span style={styles.infoValue}>~30 min</span>
            </div>
            <div style={styles.infoItem}>
              <span style={styles.infoLabel}>Role</span>
              <span style={styles.infoValue}>Marketing Exec</span>
            </div>
          </div>

          <div style={styles.instructions}>
            <h3 style={styles.instructionsTitle}>Before you begin:</h3>
            <ul style={styles.instructionsList}>
              <li>Ensure your camera and microphone are working</li>
              <li>Find a quiet, well-lit environment</li>
              <li>Do not switch tabs during the interview</li>
              <li>Answer each question within the time limit</li>
              <li>Your answers will be transcribed and scored by AI</li>
            </ul>
          </div>

          <button style={styles.startButton} onClick={handleStart}>
            Start Interview
          </button>
        </div>
      </div>
    );
  }

  // ─── Post-interview: Processing + Results screen ─────────────
  if (finished) {
    const overallScore =
      scores.filter((s) => s.score > 0).length > 0
        ? Math.round(
            scores.filter((s) => s.score > 0).reduce((sum, s) => sum + s.score, 0) /
              scores.filter((s) => s.score > 0).length
          )
        : 0;

    // Still processing
    if (processingStatus !== "done") {
      return (
        <div style={styles.container}>
          <div style={styles.card}>
            <div style={styles.processingSpinner}>
              {processingStatus === "transcribing" ? "🎧" : "🤖"}
            </div>
            <h1 style={styles.title}>Analyzing Your Responses</h1>
            <p style={styles.subtitle}>
              {processingStatus === "transcribing"
                ? `Transcribing answer ${processingQuestion + 1} of ${totalQuestions}...`
                : processingStatus === "scoring"
                  ? `Scoring answer ${processingQuestion + 1} of ${totalQuestions}...`
                  : processingStatus === "error"
                    ? "An error occurred during processing."
                    : "Preparing..."}
            </p>

            {/* Progress */}
            <div style={styles.progressBar}>
              <div
                style={{
                  ...styles.progressFill,
                  width: `${((processingQuestion + (processingStatus === "scoring" ? 0.5 : 0)) / totalQuestions) * 100}%`
                }}
              />
            </div>
            <p style={{ color: "#64748b", fontSize: 13, marginTop: 12 }}>
              Please wait while our AI reviews your interview...
            </p>

            {processingError && (
              <p style={{ color: "#ef4444", fontSize: 13, marginTop: 8 }}>{processingError}</p>
            )}
          </div>
        </div>
      );
    }

    // Results ready
    return (
      <div style={styles.container}>
        <div style={{ ...styles.resultsCard }}>
          {/* Header */}
          <div style={{ textAlign: "center" as const, marginBottom: 32 }}>
            <h1 style={styles.title}>Interview Results</h1>
            <p style={styles.subtitle}>AI-Powered Assessment Complete</p>
          </div>

          {/* Overall score */}
          <div style={styles.overallScoreBox}>
            <div style={styles.scoreCircle}>
              <span
                style={{
                  ...styles.scoreNumber,
                  color: getScoreColor(overallScore)
                }}
              >
                {overallScore}
              </span>
              <span style={styles.scoreOutOf}>/100</span>
            </div>
            <div>
              <h2 style={{ color: "#f1f5f9", margin: "0 0 4px", fontSize: 20 }}>Overall Score</h2>
              <p style={{ color: "#94a3b8", margin: 0, fontSize: 14 }}>
                {overallScore >= 80
                  ? "Excellent performance!"
                  : overallScore >= 60
                    ? "Good performance with room for improvement."
                    : overallScore >= 40
                      ? "Average performance. Review feedback below."
                      : "Needs significant improvement."}
              </p>
            </div>
          </div>

          {/* Session stats */}
          <div style={styles.statsGrid}>
            <div style={styles.statItem}>
              <span style={styles.statValue}>{scores.filter((s) => s.score > 0).length}</span>
              <span style={styles.statLabel}>Answered</span>
            </div>
            <div style={styles.statItem}>
              <span style={styles.statValue}>{scores.filter((s) => s.score === 0).length}</span>
              <span style={styles.statLabel}>Skipped</span>
            </div>
            <div style={styles.statItem}>
              <span
                style={{
                  ...styles.statValue,
                  color: tabSwitchCount > 0 ? "#ef4444" : "#22c55e"
                }}
              >
                {tabSwitchCount}
              </span>
              <span style={styles.statLabel}>Tab Switches</span>
            </div>
            <div style={styles.statItem}>
              <span
                style={{
                  ...styles.statValue,
                  color: faceAlerts.length > 0 ? "#ef4444" : "#22c55e"
                }}
              >
                {faceAlerts.length}
              </span>
              <span style={styles.statLabel}>Face Alerts</span>
            </div>
          </div>

          {/* Face detection alerts detail */}
          {faceAlerts.length > 0 && (
            <div style={styles.alertsBox}>
              <h3 style={{ color: "#fca5a5", fontSize: 14, fontWeight: 600, margin: "0 0 12px" }}>
                Proctoring Alerts
              </h3>
              {faceAlerts.map((alert, i) => (
                <div key={i} style={styles.alertRow}>
                  <span style={styles.alertType}>
                    {alert.type === "face_not_detected"
                      ? "No Face"
                      : alert.type === "multiple_faces"
                        ? "Multiple Faces"
                        : "Looking Away"}
                  </span>
                  <span style={styles.alertDetails}>{alert.details}</span>
                  <span style={styles.alertTime}>
                    {new Date(alert.timestamp).toLocaleTimeString()}
                  </span>
                </div>
              ))}
            </div>
          )}

          {/* Per-question results */}
          <h3 style={{ color: "#e2e8f0", fontSize: 16, margin: "0 0 16px" }}>
            Question Breakdown
          </h3>
          {scores.map((result, i) => (
            <div key={i} style={styles.resultCard}>
              <div style={styles.resultHeader}>
                <div style={{ flex: 1 }}>
                  <div style={styles.resultQLabel}>
                    <span style={styles.resultQNumber}>Q{i + 1}</span>
                    <span
                      style={{
                        ...styles.tag,
                        backgroundColor: getDifficultyColor(questions[i].difficulty),
                        color: "#fff",
                        fontSize: 10
                      }}
                    >
                      {questions[i].difficulty.toUpperCase()}
                    </span>
                    <span
                      style={{
                        ...styles.tag,
                        backgroundColor: "#334155",
                        color: "#e2e8f0",
                        fontSize: 10
                      }}
                    >
                      {getCategoryLabel(questions[i].category)}
                    </span>
                  </div>
                  <p style={styles.resultQuestion}>{questions[i].questionText}</p>
                </div>
                <div
                  style={{
                    ...styles.resultScoreBadge,
                    backgroundColor: getScoreColor(result.score) + "20",
                    color: getScoreColor(result.score)
                  }}
                >
                  {result.score}
                </div>
              </div>

              {result.transcript !== "(No recording)" && result.transcript !== "(Error)" && (
                <div style={styles.resultSection}>
                  <span style={styles.resultSectionLabel}>Your Answer</span>
                  <p style={styles.resultSectionText}>{result.transcript}</p>
                </div>
              )}

              <div style={styles.resultSection}>
                <span style={styles.resultSectionLabel}>Feedback</span>
                <p style={styles.resultSectionText}>{result.feedback}</p>
              </div>

              {result.strengths !== "N/A" && (
                <div style={styles.resultColumns}>
                  <div style={{ ...styles.resultSection, flex: 1 }}>
                    <span style={{ ...styles.resultSectionLabel, color: "#22c55e" }}>
                      Strengths
                    </span>
                    <p style={styles.resultSectionText}>{result.strengths}</p>
                  </div>
                  <div style={{ ...styles.resultSection, flex: 1 }}>
                    <span style={{ ...styles.resultSectionLabel, color: "#f97316" }}>
                      To Improve
                    </span>
                    <p style={styles.resultSectionText}>{result.improvements}</p>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    );
  }

  // ─── Active interview screen ─────────────────────────────────
  return (
    <div style={styles.container}>
      {/* Tab switch warning overlay */}
      {showTabWarning && (
        <div style={styles.warningOverlay}>
          <div style={styles.warningBox}>
            <span style={styles.warningIcon}>&#9888;</span>
            <div>
              <strong style={{ color: "#fbbf24" }}>Tab switch detected!</strong>
              <p style={{ color: "#fcd34d", margin: "4px 0 0", fontSize: 13 }}>
                This activity has been logged. ({tabSwitchCount} total)
              </p>
            </div>
          </div>
        </div>
      )}

      <div style={styles.interviewCard}>
        {/* Header row */}
        <div style={styles.header}>
          <span style={styles.questionCount}>
            Question {currentIndex + 1} of {totalQuestions}
          </span>

          {/* Live timer */}
          <span
            style={{
              ...styles.timer,
              color: timerExpired ? "#ef4444" : timerUrgent ? "#fbbf24" : "#e2e8f0",
              borderColor: timerExpired ? "#ef4444" : timerUrgent ? "#fbbf24" : "transparent"
            }}
          >
            {timerExpired ? "TIME UP" : `⏱ ${formatTime(timeLeft)}`}
          </span>
        </div>

        {/* Progress bar */}
        <div style={styles.progressBar}>
          <div
            style={{
              ...styles.progressFill,
              width: `${((currentIndex + 1) / totalQuestions) * 100}%`
            }}
          />
        </div>

        {/* Tags + tab switch badge */}
        <div style={styles.tags}>
          <span
            style={{
              ...styles.tag,
              backgroundColor: getDifficultyColor(current.difficulty),
              color: "#fff"
            }}
          >
            {current.difficulty.toUpperCase()}
          </span>
          <span style={{ ...styles.tag, backgroundColor: "#334155", color: "#e2e8f0" }}>
            {getCategoryLabel(current.category)}
          </span>
          {hasRecording && (
            <span style={{ ...styles.tag, backgroundColor: "#14532d", color: "#86efac" }}>
              &#10003; Recorded
            </span>
          )}
          {tabSwitchCount > 0 && (
            <span style={{ ...styles.tag, backgroundColor: "#7f1d1d", color: "#fca5a5" }}>
              &#9888; {tabSwitchCount} tab switch{tabSwitchCount > 1 ? "es" : ""}
            </span>
          )}
        </div>

        {/* Main content: question + webcam side by side */}
        <div style={styles.mainContent}>
          {/* Left: question + answer area */}
          <div style={styles.leftPane}>
            <div style={styles.questionBox}>
              <p style={styles.questionText}>{current.questionText}</p>
            </div>

            {/* Recording controls */}
            <div style={styles.answerArea}>
              {isRecording ? (
                <>
                  <div style={styles.recordingIndicator}>
                    <span style={styles.recordingDot} />
                    <span style={{ color: "#ef4444", fontWeight: 600, fontSize: 14 }}>
                      Recording...
                    </span>
                  </div>
                  <p style={styles.answerPlaceholder}>
                    Speak your answer clearly. Click stop when finished.
                  </p>
                  <button style={styles.stopButton} onClick={stopRecording}>
                    &#9632; Stop Recording
                  </button>
                </>
              ) : (
                <>
                  <div style={styles.micIcon}>🎙</div>
                  <p style={styles.answerPlaceholder}>
                    {timerExpired
                      ? "Time is up for this question. Move to the next one."
                      : hasRecording
                        ? "Answer recorded. You can re-record or move to the next question."
                        : "Click the button below to start recording your answer."}
                  </p>
                  <button
                    style={{
                      ...styles.recordButton,
                      opacity: !cameraReady || timerExpired ? 0.4 : 1,
                      cursor: !cameraReady || timerExpired ? "not-allowed" : "pointer"
                    }}
                    onClick={startRecording}
                    disabled={!cameraReady || timerExpired}
                  >
                    {hasRecording ? "↻ Re-record" : "● Start Recording"}
                  </button>
                </>
              )}
            </div>
          </div>

          {/* Right: webcam feed */}
          <div style={styles.rightPane}>
            <div style={styles.webcamContainer}>
              <video
                ref={videoRef}
                autoPlay
                muted
                playsInline
                style={styles.webcamVideo}
              />
              {!cameraReady && !mediaError && (
                <div style={styles.webcamPlaceholder}>
                  <p style={{ color: "#94a3b8", fontSize: 13 }}>Starting camera...</p>
                </div>
              )}
              {mediaError && (
                <div style={styles.webcamPlaceholder}>
                  <p style={{ color: "#ef4444", fontSize: 13 }}>&#9888; {mediaError}</p>
                  <button
                    style={{ ...styles.retryButton, marginTop: 8 }}
                    onClick={startMedia}
                  >
                    Retry
                  </button>
                </div>
              )}
              {cameraReady && (
                <div style={styles.webcamStatus}>
                  <span style={styles.liveDot} />
                  LIVE
                </div>
              )}
            </div>

            {/* Recording status indicator */}
            {isRecording && (
              <div style={styles.recBadge}>
                <span style={styles.recordingDot} />
                REC
              </div>
            )}

            {/* Face detection status */}
            {faceModelLoaded && (
              <div
                style={{
                  ...styles.faceStatusBox,
                  borderColor:
                    faceCount === 0
                      ? "#ef4444"
                      : faceCount > 1
                        ? "#ef4444"
                        : isLookingAway
                          ? "#fbbf24"
                          : "#22c55e"
                }}
              >
                <span style={{ fontSize: 14 }}>
                  {faceCount === 0
                    ? "⚠"
                    : faceCount > 1
                      ? "⚠"
                      : isLookingAway
                        ? "👀"
                        : "✓"}
                </span>
                <span
                  style={{
                    fontSize: 11,
                    color:
                      faceCount === 0
                        ? "#fca5a5"
                        : faceCount > 1
                          ? "#fca5a5"
                          : isLookingAway
                            ? "#fcd34d"
                            : "#86efac"
                  }}
                >
                  {faceStatus}
                </span>
              </div>
            )}
            {!faceModelLoaded && cameraReady && (
              <div style={styles.faceStatusBox}>
                <span style={{ fontSize: 11, color: "#94a3b8" }}>Loading face detection...</span>
              </div>
            )}
          </div>
        </div>

        {/* Navigation */}
        <div style={styles.nav}>
          <button
            style={{
              ...styles.navButton,
              opacity: currentIndex === 0 ? 0.4 : 1,
              cursor: currentIndex === 0 ? "not-allowed" : "pointer"
            }}
            onClick={handlePrev}
            disabled={currentIndex === 0}
          >
            ← Previous
          </button>
          <button style={styles.nextButton} onClick={handleNext}>
            {currentIndex === totalQuestions - 1 ? "Finish Interview" : "Next Question →"}
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Inline styles ──────────────────────────────────────────────
const styles: Record<string, React.CSSProperties> = {
  container: {
    minHeight: "100vh",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    background: "linear-gradient(135deg, #0f172a 0%, #1e293b 100%)",
    fontFamily: "var(--font-body, system-ui, sans-serif)",
    padding: 24,
    position: "relative"
  },
  card: {
    background: "#1e293b",
    borderRadius: 16,
    padding: "48px 40px",
    maxWidth: 520,
    width: "100%",
    textAlign: "center" as const,
    border: "1px solid #334155"
  },
  interviewCard: {
    background: "#1e293b",
    borderRadius: 16,
    padding: "36px 40px",
    maxWidth: 960,
    width: "100%",
    border: "1px solid #334155"
  },
  resultsCard: {
    background: "#1e293b",
    borderRadius: 16,
    padding: "40px",
    maxWidth: 800,
    width: "100%",
    border: "1px solid #334155"
  },
  title: {
    color: "#f1f5f9",
    fontSize: 28,
    fontWeight: 700,
    margin: "0 0 8px",
    fontFamily: "var(--font-display, system-ui, sans-serif)"
  },
  subtitle: {
    color: "#94a3b8",
    fontSize: 16,
    margin: "0 0 32px"
  },
  infoGrid: {
    display: "flex",
    justifyContent: "center",
    gap: 32,
    marginBottom: 32
  },
  infoItem: {
    display: "flex",
    flexDirection: "column" as const,
    alignItems: "center",
    gap: 4
  },
  infoLabel: {
    color: "#64748b",
    fontSize: 12,
    textTransform: "uppercase" as const,
    letterSpacing: 1
  },
  infoValue: {
    color: "#e2e8f0",
    fontSize: 20,
    fontWeight: 600
  },
  instructions: {
    textAlign: "left" as const,
    background: "#0f172a",
    borderRadius: 10,
    padding: "20px 24px",
    marginBottom: 32
  },
  instructionsTitle: {
    color: "#e2e8f0",
    fontSize: 14,
    fontWeight: 600,
    margin: "0 0 12px"
  },
  instructionsList: {
    color: "#94a3b8",
    fontSize: 14,
    margin: 0,
    paddingLeft: 20,
    lineHeight: 1.8
  },
  startButton: {
    background: "linear-gradient(135deg, #6366f1, #8b5cf6)",
    color: "#fff",
    border: "none",
    borderRadius: 10,
    padding: "14px 48px",
    fontSize: 16,
    fontWeight: 600,
    cursor: "pointer"
  },
  header: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16
  },
  questionCount: {
    color: "#94a3b8",
    fontSize: 14,
    fontWeight: 500
  },
  timer: {
    fontSize: 16,
    fontWeight: 700,
    background: "#0f172a",
    padding: "8px 16px",
    borderRadius: 8,
    border: "1px solid transparent",
    fontVariantNumeric: "tabular-nums"
  },
  progressBar: {
    height: 4,
    background: "#334155",
    borderRadius: 2,
    marginBottom: 24,
    overflow: "hidden" as const
  },
  progressFill: {
    height: "100%",
    background: "linear-gradient(90deg, #6366f1, #8b5cf6)",
    borderRadius: 2,
    transition: "width 0.3s ease"
  },
  tags: {
    display: "flex",
    gap: 8,
    marginBottom: 24,
    flexWrap: "wrap" as const
  },
  tag: {
    fontSize: 11,
    fontWeight: 700,
    padding: "4px 12px",
    borderRadius: 20,
    letterSpacing: 0.5
  },
  mainContent: {
    display: "flex",
    gap: 24,
    marginBottom: 24,
    alignItems: "flex-start"
  },
  leftPane: {
    flex: 1,
    minWidth: 0
  },
  rightPane: {
    width: 280,
    flexShrink: 0,
    display: "flex",
    flexDirection: "column" as const,
    gap: 12
  },
  questionBox: {
    background: "#0f172a",
    borderRadius: 12,
    padding: "28px 24px",
    marginBottom: 16,
    borderLeft: "4px solid #6366f1"
  },
  questionText: {
    color: "#f1f5f9",
    fontSize: 18,
    fontWeight: 500,
    lineHeight: 1.6,
    margin: 0
  },
  answerArea: {
    background: "#0f172a",
    borderRadius: 12,
    padding: "24px",
    textAlign: "center" as const,
    border: "2px dashed #334155"
  },
  micIcon: {
    fontSize: 36,
    marginBottom: 8
  },
  answerPlaceholder: {
    color: "#64748b",
    fontSize: 14,
    lineHeight: 1.6,
    margin: "0 0 16px"
  },
  recordButton: {
    background: "linear-gradient(135deg, #dc2626, #ef4444)",
    color: "#fff",
    border: "none",
    borderRadius: 8,
    padding: "10px 24px",
    fontSize: 14,
    fontWeight: 600,
    cursor: "pointer"
  },
  stopButton: {
    background: "#334155",
    color: "#f1f5f9",
    border: "1px solid #475569",
    borderRadius: 8,
    padding: "10px 24px",
    fontSize: 14,
    fontWeight: 600,
    cursor: "pointer",
    marginTop: 4
  },
  recordingIndicator: {
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    marginBottom: 12
  },
  recordingDot: {
    width: 10,
    height: 10,
    borderRadius: "50%",
    backgroundColor: "#ef4444",
    display: "inline-block",
    animation: "none",
    boxShadow: "0 0 8px #ef4444"
  },
  webcamContainer: {
    position: "relative" as const,
    borderRadius: 12,
    overflow: "hidden" as const,
    background: "#0f172a",
    border: "2px solid #334155",
    aspectRatio: "4/3"
  },
  webcamVideo: {
    width: "100%",
    height: "100%",
    objectFit: "cover" as const,
    display: "block",
    transform: "scaleX(-1)"
  },
  webcamPlaceholder: {
    position: "absolute" as const,
    inset: 0,
    display: "flex",
    flexDirection: "column" as const,
    alignItems: "center",
    justifyContent: "center",
    background: "#0f172a"
  },
  webcamStatus: {
    position: "absolute" as const,
    top: 8,
    left: 8,
    display: "flex",
    alignItems: "center",
    gap: 6,
    background: "rgba(0,0,0,0.6)",
    padding: "4px 10px",
    borderRadius: 6,
    color: "#22c55e",
    fontSize: 11,
    fontWeight: 700,
    letterSpacing: 1
  },
  liveDot: {
    width: 8,
    height: 8,
    borderRadius: "50%",
    backgroundColor: "#22c55e",
    display: "inline-block"
  },
  recBadge: {
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    background: "#7f1d1d",
    color: "#fca5a5",
    padding: "6px 0",
    borderRadius: 8,
    fontSize: 12,
    fontWeight: 700,
    letterSpacing: 1
  },
  retryButton: {
    background: "#334155",
    color: "#e2e8f0",
    border: "none",
    borderRadius: 6,
    padding: "6px 16px",
    fontSize: 12,
    cursor: "pointer"
  },
  nav: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center"
  },
  navButton: {
    background: "transparent",
    color: "#94a3b8",
    border: "1px solid #334155",
    borderRadius: 8,
    padding: "10px 20px",
    fontSize: 14,
    fontWeight: 500,
    cursor: "pointer"
  },
  nextButton: {
    background: "linear-gradient(135deg, #6366f1, #8b5cf6)",
    color: "#fff",
    border: "none",
    borderRadius: 8,
    padding: "10px 24px",
    fontSize: 14,
    fontWeight: 600,
    cursor: "pointer"
  },
  warningOverlay: {
    position: "fixed" as const,
    top: 24,
    left: "50%",
    transform: "translateX(-50%)",
    zIndex: 1000
  },
  warningBox: {
    display: "flex",
    alignItems: "center",
    gap: 12,
    background: "#78350f",
    border: "1px solid #fbbf24",
    borderRadius: 10,
    padding: "12px 20px",
    boxShadow: "0 8px 32px rgba(0,0,0,0.4)"
  },
  warningIcon: {
    fontSize: 28,
    color: "#fbbf24"
  },
  // Processing
  processingSpinner: {
    fontSize: 56,
    marginBottom: 16
  },
  // Results
  overallScoreBox: {
    display: "flex",
    alignItems: "center",
    gap: 24,
    background: "#0f172a",
    borderRadius: 12,
    padding: "24px 28px",
    marginBottom: 24
  },
  scoreCircle: {
    display: "flex",
    alignItems: "baseline",
    gap: 2
  },
  scoreNumber: {
    fontSize: 48,
    fontWeight: 800,
    fontFamily: "var(--font-display, system-ui, sans-serif)"
  },
  scoreOutOf: {
    fontSize: 18,
    color: "#64748b",
    fontWeight: 600
  },
  statsGrid: {
    display: "flex",
    gap: 16,
    marginBottom: 32
  },
  statItem: {
    flex: 1,
    background: "#0f172a",
    borderRadius: 10,
    padding: "16px",
    textAlign: "center" as const
  },
  statValue: {
    display: "block",
    fontSize: 24,
    fontWeight: 700,
    color: "#e2e8f0"
  },
  statLabel: {
    display: "block",
    fontSize: 12,
    color: "#64748b",
    marginTop: 4,
    textTransform: "uppercase" as const,
    letterSpacing: 0.5
  },
  resultCard: {
    background: "#0f172a",
    borderRadius: 12,
    padding: "20px 24px",
    marginBottom: 16,
    border: "1px solid #334155"
  },
  resultHeader: {
    display: "flex",
    alignItems: "flex-start",
    gap: 16,
    marginBottom: 16
  },
  resultQLabel: {
    display: "flex",
    alignItems: "center",
    gap: 8,
    marginBottom: 8
  },
  resultQNumber: {
    color: "#6366f1",
    fontWeight: 700,
    fontSize: 14
  },
  resultQuestion: {
    color: "#e2e8f0",
    fontSize: 15,
    lineHeight: 1.5,
    margin: 0
  },
  resultScoreBadge: {
    fontSize: 24,
    fontWeight: 800,
    padding: "8px 16px",
    borderRadius: 10,
    flexShrink: 0
  },
  resultSection: {
    marginBottom: 12
  },
  resultSectionLabel: {
    display: "block",
    fontSize: 11,
    fontWeight: 700,
    color: "#6366f1",
    textTransform: "uppercase" as const,
    letterSpacing: 1,
    marginBottom: 6
  },
  resultSectionText: {
    color: "#cbd5e1",
    fontSize: 14,
    lineHeight: 1.6,
    margin: 0
  },
  resultColumns: {
    display: "flex",
    gap: 16
  },
  // Face detection
  faceStatusBox: {
    display: "flex",
    alignItems: "center",
    gap: 8,
    padding: "8px 12px",
    background: "#0f172a",
    borderRadius: 8,
    border: "1px solid #334155",
    transition: "border-color 0.3s"
  },
  // Proctoring alerts on results
  alertsBox: {
    background: "#0f172a",
    borderRadius: 12,
    padding: "20px 24px",
    marginBottom: 24,
    border: "1px solid #7f1d1d"
  },
  alertRow: {
    display: "flex",
    alignItems: "center",
    gap: 12,
    padding: "8px 0",
    borderBottom: "1px solid #1e293b",
    fontSize: 13
  },
  alertType: {
    color: "#fca5a5",
    fontWeight: 600,
    minWidth: 100,
    fontSize: 12,
    textTransform: "uppercase" as const
  },
  alertDetails: {
    color: "#94a3b8",
    flex: 1
  },
  alertTime: {
    color: "#64748b",
    fontSize: 12,
    flexShrink: 0
  }
};
