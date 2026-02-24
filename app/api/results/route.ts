import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "../../../lib/mongodb";
import { ResultModel } from "../../../models/Result";

export async function POST(req: NextRequest) {
  try {
    await connectDB();
    const body = await req.json();

    const result = await ResultModel.create({
      ...body,
      startedAt: body.startedAt || new Date(),
      status: body.status || "completed"
    });

    return NextResponse.json({ id: result._id }, { status: 201 });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to save results";
    console.error("Save result error:", message);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function GET(req: NextRequest) {
  try {
    await connectDB();
    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");

    if (id) {
      const result = await ResultModel.findById(id);
      if (!result) return NextResponse.json({ error: "Not found" }, { status: 404 });
      return NextResponse.json(result);
    }

    const results = await ResultModel.find().sort({ createdAt: -1 });
    return NextResponse.json(results);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to fetch results";
    console.error("Fetch result error:", message);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
