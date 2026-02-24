import { NextRequest, NextResponse } from "next/server";
import { openai } from "../../../lib/openai";

interface ScoreRequest {
  questionText: string;
  idealAnswer: string;
  candidateAnswer: string;
  category: string;
  difficulty: string;
}

export async function POST(req: NextRequest) {
  try {
    const body: ScoreRequest = await req.json();
    const { questionText, idealAnswer, candidateAnswer, category, difficulty } = body;

    if (!questionText || !candidateAnswer) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }

    const prompt = `You are an expert interviewer. Score the candidate's answer to the following interview question.

Question (${category}, ${difficulty}):
"${questionText}"

Ideal Answer:
"${idealAnswer}"

Candidate's Answer:
"${candidateAnswer}"

Evaluate the candidate's answer and respond with ONLY a valid JSON object (no markdown, no code fences):
{
  "score": <number 0-100>,
  "feedback": "<2-3 sentences of constructive feedback>",
  "strengths": "<what the candidate did well>",
  "improvements": "<specific areas to improve>"
}

Scoring guidelines:
- 90-100: Excellent, covers all key points with depth
- 70-89: Good, covers most key points
- 50-69: Adequate, covers some key points but missing important aspects
- 30-49: Below average, misses major points
- 0-29: Poor, irrelevant or incorrect answer`;

    const completion = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [{ role: "user", content: prompt }],
      temperature: 0.3
    });

    const responseText = completion.choices[0]?.message?.content?.trim() || "";

    const result = JSON.parse(responseText);

    return NextResponse.json(result);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Scoring failed";
    console.error("Scoring error:", message);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
