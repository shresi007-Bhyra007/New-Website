import mongoose from "mongoose";
import { InterviewModel } from "../models/Interview";

const MONGODB_URI = process.env.MONGODB_URI || "mongodb://localhost:27017/talentproof";

const sampleInterview = {
  title: "Frontend Developer Interview",
  role: "Frontend Developer",
  totalDuration: 1800,
  questions: [
    {
      questionText: "Explain the difference between 'let', 'const', and 'var' in JavaScript.",
      idealAnswer:
        "var is function-scoped, hoisted, and can be re-declared. let is block-scoped, not hoisted to the top, and cannot be re-declared in the same scope. const is block-scoped like let but cannot be reassigned after initialization, though object properties can still be mutated.",
      category: "technical" as const,
      difficulty: "easy" as const,
      timeLimit: 120
    },
    {
      questionText: "What is the Virtual DOM in React and why is it useful?",
      idealAnswer:
        "The Virtual DOM is a lightweight JavaScript representation of the actual DOM. React uses it to batch and optimize updates — when state changes, React creates a new Virtual DOM tree, diffs it against the previous one, and applies only the minimal set of changes to the real DOM. This makes updates faster than direct DOM manipulation.",
      category: "technical" as const,
      difficulty: "medium" as const,
      timeLimit: 150
    },
    {
      questionText: "Describe a time you had to meet a tight deadline. How did you handle it?",
      idealAnswer:
        "A strong answer includes: identifying priorities, breaking the work into manageable tasks, communicating with the team, managing expectations, and delivering a focused solution on time. Bonus for mentioning what they learned from the experience.",
      category: "behavioral" as const,
      difficulty: "medium" as const,
      timeLimit: 180
    },
    {
      questionText:
        "You discover a critical bug in production on a Friday evening. Walk us through your response.",
      idealAnswer:
        "Assess severity and impact first. If it affects users, communicate with stakeholders immediately. Attempt a quick fix or rollback if possible. Document the issue and root cause. Follow up with a post-mortem and preventive measures the following week.",
      category: "situational" as const,
      difficulty: "hard" as const,
      timeLimit: 180
    },
    {
      questionText: "What are closures in JavaScript? Give a practical example.",
      idealAnswer:
        "A closure is a function that retains access to variables from its outer (enclosing) scope even after that outer function has returned. Practical examples include data privacy patterns, factory functions, and event handlers that remember state.",
      category: "technical" as const,
      difficulty: "medium" as const,
      timeLimit: 150
    }
  ]
};

async function seed() {
  await mongoose.connect(MONGODB_URI);
  console.log("Connected to MongoDB");

  await InterviewModel.deleteMany({});
  const interview = await InterviewModel.create(sampleInterview);
  console.log(`Seeded interview: ${interview.title} (${interview._id})`);

  await mongoose.disconnect();
  console.log("Done.");
}

seed().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
