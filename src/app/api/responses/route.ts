import { NextRequest, NextResponse } from "next/server";
import {
  computeDatasetFromResponses,
  validateSurveyPayload,
} from "@/lib/ahpTopsis";
import { getSurveyResponses, insertSurveyResponse } from "@/lib/surveyRepo";

export const dynamic = "force-dynamic";

const RATE_WINDOW_MS = 60_000;
const RATE_MAX_REQUESTS = 10;
const submissionBuckets = new Map<string, number[]>();

function isRateLimited(clientKey: string): boolean {
  const now = Date.now();
  const prev = submissionBuckets.get(clientKey) ?? [];
  const recent = prev.filter((ts) => now - ts < RATE_WINDOW_MS);
  if (recent.length >= RATE_MAX_REQUESTS) {
    submissionBuckets.set(clientKey, recent);
    return true;
  }
  recent.push(now);
  submissionBuckets.set(clientKey, recent);
  return false;
}

function getClientIp(request: NextRequest): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0].trim();
  return request.headers.get("x-real-ip") ?? "local";
}

export async function GET() {
  const { rows, source, warning } = await getSurveyResponses();
  return NextResponse.json({
    source,
    warning,
    count: rows.length,
    responses: rows.slice(0, 200),
  });
}

export async function POST(request: NextRequest) {
  const clientIp = getClientIp(request);
  if (isRateLimited(clientIp)) {
    return NextResponse.json(
      { error: "Terlalu banyak pengiriman dalam 1 menit. Coba lagi sebentar." },
      { status: 429 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Body request harus berupa JSON yang valid." },
      { status: 400 }
    );
  }

  const parsed = validateSurveyPayload(body);
  if (!parsed.ok) {
    return NextResponse.json({ error: parsed.error }, { status: 422 });
  }

  const insertResult = await insertSurveyResponse(parsed.data);
  if (!insertResult.ok) {
    return NextResponse.json(
      { error: insertResult.message },
      { status: insertResult.status }
    );
  }

  const { rows, source } = await getSurveyResponses();
  const dataset = computeDatasetFromResponses(rows, source);

  return NextResponse.json(
    {
      inserted: insertResult.row,
      source,
      count: rows.length,
      dataset,
    },
    { status: 201 }
  );
}
