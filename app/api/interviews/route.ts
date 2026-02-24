import { NextResponse } from "next/server";
import { connectDB } from "../../../lib/mongodb";
import { InterviewModel } from "../../../models/Interview";

export async function GET() {
  await connectDB();
  const interviews = await InterviewModel.find().sort({ createdAt: -1 });
  return NextResponse.json(interviews);
}
