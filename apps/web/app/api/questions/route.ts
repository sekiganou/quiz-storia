import { NextResponse } from "next/server";
import { getQuestions } from "@/lib/questions";

export async function GET() {
  return NextResponse.json(await getQuestions());
}
