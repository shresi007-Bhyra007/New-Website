import mongoose, { Schema, Model } from "mongoose";
import type { Result } from "../types/interview";

const EmotionDataSchema = new Schema({
  timestamp: { type: Number, required: true },
  emotion: { type: String, required: true },
  confidence: { type: Number, required: true }
});

const CheatFlagSchema = new Schema({
  timestamp: { type: Number, required: true },
  type: {
    type: String,
    enum: ["tab_switch", "face_not_detected", "multiple_faces", "looking_away", "audio_anomaly"],
    required: true
  },
  details: { type: String, required: true }
});

const QuestionResultSchema = new Schema({
  questionIndex: { type: Number, required: true },
  transcript: { type: String, default: "" },
  score: { type: Number, default: 0, min: 0, max: 100 },
  feedback: { type: String, default: "" }
});

const ResultSchema = new Schema<Result>(
  {
    interviewId: {
      type: String,
      ref: "Interview",
      required: true
    },
    candidateName: { type: String, required: true },
    candidateEmail: { type: String, required: true },
    overallScore: { type: Number, default: 0, min: 0, max: 100 },
    questionResults: { type: [QuestionResultSchema], default: [] },
    emotionData: { type: [EmotionDataSchema], default: [] },
    cheatFlags: { type: [CheatFlagSchema], default: [] },
    startedAt: { type: Date, required: true },
    completedAt: { type: Date },
    status: {
      type: String,
      enum: ["in_progress", "completed", "flagged"],
      default: "in_progress"
    }
  },
  { timestamps: true }
);

export const ResultModel: Model<Result> =
  mongoose.models.Result || mongoose.model<Result>("Result", ResultSchema);
