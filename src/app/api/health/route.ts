import { NextResponse } from "next/server";

export const runtime = "nodejs";

/**
 * GET /api/health
 *
 * Lightweight readiness endpoint that reports whether the required
 * Ultralytics environment variables are configured on the server
 * without exposing their values.
 */
export async function GET() {
  const hasApiKey = Boolean(process.env.ULTRALYTICS_API_KEY?.trim());
  const hasEndpointUrl = Boolean(process.env.ULTRALYTICS_ENDPOINT_URL?.trim());

  return NextResponse.json({
    ok: true,
    configured: hasApiKey && hasEndpointUrl,
  });
}
