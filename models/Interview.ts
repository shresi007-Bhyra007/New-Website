import mongoose, { Schema, Model } from "mongoose";
import type { Interview } from "../types/interview";

const QuestionSchema = new Schema({
  questionText: { type: String, required: true },
  idealAnswer: { type: String, required: true },
  category: {
    type: String,
    enum: ["technical", "behavioral", "situational"],
    required: true
  },
  difficulty: {
    type: String,
    enum: ["easy", "medium", "hard"],
    required: true
  },
  timeLimit: { type: Number, required: true, default: 120 }
});

const InterviewSchema = new Schema<Interview>(
  {
    title: { type: String, required: true },
    role: { type: String, required: true },
    questions: { type: [QuestionSchema], required: true },
    totalDuration: { type: Number, required: true }
  },
  { timestamps: true }
);

export const InterviewModel: Model<Interview> =
  mongoose.models.Interview || mongoose.model<Interview>("Interview", InterviewSchema);
