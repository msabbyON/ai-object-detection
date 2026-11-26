import { NextResponse } from "next/server";
import {
  API_REQUEST_CONFIDENCE,
  DetectApiError,
  DetectApiResponse,
  Detection,
  hasValidImageMagicBytes,
  validateImageFile,
} from "@/lib/validation";

/**
 * Force Node.js runtime so standard `FormData`, `Blob`, and `process.env`
 * behave predictably both locally and on Vercel.
 */
export const runtime = "nodejs";

/** Shape of a single prediction returned by the Ultralytics Platform endpoint. */
interface UltralyticsResultItem {
  name?: string;
  class?: number;
  confidence?: number;
  box?: {
    x1?: number;
    y1?: number;
    x2?: number;
    y2?: number;
  };
}

/** Top-level JSON schema returned by Ultralytics Platform `/predict`. */
interface UltralyticsPredictResponse {
  images?: Array<{
    shape?: [number, number];
    results?: UltralyticsResultItem[];
  }>;
  metadata?: {
    imageCount?: number;
    functionTimeCall?: number;
  };
}

/**
 * POST /api/detect
 *
 * Receives an uploaded image from the browser, validates its type and size,
 * forwards it securely to the Ultralytics Platform deployment endpoint using
 * server-only environment variables, and returns normalized detections.
 *
 * Uploaded images are processed strictly in memory and are never logged or stored.
 */
export async function POST(
  request: Request
): Promise<NextResponse<DetectApiResponse | DetectApiError>> {
  const apiKey = process.env.ULTRALYTICS_API_KEY?.trim();
  const endpointUrl = process.env.ULTRALYTICS_ENDPOINT_URL?.trim();

  if (!apiKey || !endpointUrl) {
    return NextResponse.json(
      {
        error:
          "Server is not configured yet. Please set ULTRALYTICS_API_KEY and ULTRALYTICS_ENDPOINT_URL in .env.local (or Vercel environment variables).",
      },
      { status: 500 }
    );
  }

  let incomingFormData: FormData;
  try {
    incomingFormData = await request.formData();
  } catch {
    return NextResponse.json(
      { error: "Invalid request body. Expected multipart/form-data with an image file." },
      { status: 400 }
    );
  }

  const uploadedEntry = incomingFormData.get("file");
  if (!uploadedEntry || !(uploadedEntry instanceof Blob)) {
    return NextResponse.json(
      { error: "No image file was provided. Please select or capture an image first." },
      { status: 400 }
    );
  }

  const fileName =
    uploadedEntry instanceof File && uploadedEntry.name
      ? uploadedEntry.name
      : "upload.jpg";

  const validationError = validateImageFile({
    name: fileName,
    type: uploadedEntry.type,
    size: uploadedEntry.size,
  });

  if (validationError) {
    return NextResponse.json({ error: validationError }, { status: 400 });
  }

  // Read binary bytes once in memory to verify magic bytes and forward cleanly.
  const arrayBuffer = await uploadedEntry.arrayBuffer();
  const bytes = new Uint8Array(arrayBuffer);

  if (!hasValidImageMagicBytes(bytes)) {
    return NextResponse.json(
      {
        error:
          "The uploaded file does not appear to be a valid JPG, PNG, or WEBP image.",
      },
      { status: 400 }
    );
  }

  // Build the multipart/form-data payload expected by Ultralytics `/predict`.
  const forwardFormData = new FormData();
  const imageBlob = new Blob([bytes], {
    type: uploadedEntry.type || "image/jpeg",
  });
  forwardFormData.append("file", imageBlob, fileName);
  forwardFormData.append("conf", String(API_REQUEST_CONFIDENCE));

  let upstreamResponse: Response;
  try {
    upstreamResponse = await fetch(endpointUrl, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
      },
      body: forwardFormData,
      signal: AbortSignal.timeout(55_000),
    });
  } catch (err) {
    const isTimeout =
      err instanceof Error &&
      (err.name === "TimeoutError" || err.name === "AbortError");
    return NextResponse.json(
      {
        error: isTimeout
          ? "The detection request timed out. The model endpoint may be waking up—please try again."
          : "Could not reach the detection service. Please check your internet connection and endpoint URL.",
      },
      { status: 502 }
    );
  }

  if (!upstreamResponse.ok) {
    const message = mapUpstreamErrorMessage(upstreamResponse.status);
    return NextResponse.json(
      { error: message },
      { status: upstreamResponse.status >= 500 ? 502 : upstreamResponse.status }
    );
  }

  let payload: UltralyticsPredictResponse;
  try {
    payload = (await upstreamResponse.json()) as UltralyticsPredictResponse;
  } catch {
    return NextResponse.json(
      { error: "Received an unreadable response from the detection service." },
      { status: 502 }
    );
  }

  const firstImage = payload.images?.[0];
  const rawResults = Array.isArray(firstImage?.results) ? firstImage.results : [];

  const detections: Detection[] = rawResults
    .filter(
      (item) =>
        item.box &&
        typeof item.box.x1 === "number" &&
        typeof item.box.y1 === "number" &&
        typeof item.box.x2 === "number" &&
        typeof item.box.y2 === "number" &&
        typeof item.confidence === "number"
    )
    .map((item, index) => {
      const classId = typeof item.class === "number" ? item.class : 0;
      const label =
        typeof item.name === "string" && item.name.trim().length > 0
          ? item.name.trim()
          : `Class ${classId}`;

      return {
        id: `${index}-${label}-${item.confidence}`,
        classId,
        label,
        confidence: item.confidence as number,
        box: {
          x1: item.box!.x1 as number,
          y1: item.box!.y1 as number,
          x2: item.box!.x2 as number,
          y2: item.box!.y2 as number,
        },
      };
    })
    .sort((a, b) => b.confidence - a.confidence);

  const imageShape =
    Array.isArray(firstImage?.shape) && firstImage.shape.length === 2
      ? ([Number(firstImage.shape[0]), Number(firstImage.shape[1])] as [
          number,
          number,
        ])
      : null;

  const inferenceTimeMs =
    typeof payload.metadata?.functionTimeCall === "number"
      ? Math.round(payload.metadata.functionTimeCall * 1000)
      : null;

  return NextResponse.json({
    detections,
    imageShape,
    inferenceTimeMs,
  });
}

function mapUpstreamErrorMessage(status: number): string {
  switch (status) {
    case 400:
    case 422:
      return "The detection service could not process this image. Please try another JPG, PNG, or WEBP photo.";
    case 401:
    case 403:
      return "Authentication failed with the Ultralytics endpoint. Please check your ULTRALYTICS_API_KEY.";
    case 404:
      return "Detection endpoint not found. Please check your ULTRALYTICS_ENDPOINT_URL.";
    case 413:
      return "Image is too large for the detection endpoint.";
    case 429:
      return "The detection service is busy (rate limit reached). Please wait a moment and try again.";
    default:
      return `Detection service error (HTTP ${status}). Please try again in a moment.`;
  }
}
