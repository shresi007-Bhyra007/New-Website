import { NextRequest, NextResponse } from "next/server";
import { openai } from "../../../lib/openai";

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const audioFile = formData.get("audio") as File | null;

    if (!audioFile) {
      return NextResponse.json({ error: "No audio file provided" }, { status: 400 });
    }

    const transcription = await openai.audio.transcriptions.create({
      file: audioFile,
      model: "whisper-1",
      response_format: "text"
    });

    return NextResponse.json({ transcript: transcription });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Transcription failed";
    console.error("Transcription error:", message);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
