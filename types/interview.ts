export interface Question {
  questionText: string;
  idealAnswer: string;
  category: "technical" | "behavioral" | "situational";
  difficulty: "easy" | "medium" | "hard";
  timeLimit: number; // seconds
}

export interface Interview {
  _id?: string;
  title: string;
  role: string;
  questions: Question[];
  totalDuration: number; // seconds
  createdAt?: Date;
  updatedAt?: Date;
}

export interface EmotionData {
  timestamp: number;
  emotion: string;
  confidence: number;
}

export interface CheatFlag {
  timestamp: number;
  type: "tab_switch" | "face_not_detected" | "multiple_faces" | "looking_away" | "audio_anomaly";
  details: string;
}

export interface QuestionResult {
  questionIndex: number;
  transcript: string;
  score: number; // 0–100
  feedback: string;
}

export interface Result {
  _id?: string;
  interviewId: string;
  candidateName: string;
  candidateEmail: string;
  overallScore: number; // 0–100
  questionResults: QuestionResult[];
  emotionData: EmotionData[];
  cheatFlags: CheatFlag[];
  startedAt: Date;
  completedAt?: Date;
  status: "in_progress" | "completed" | "flagged";
  createdAt?: Date;
  updatedAt?: Date;
}
