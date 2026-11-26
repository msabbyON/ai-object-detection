/**
 * Shared validation rules and TypeScript types used by both the browser UI
 * and the server-side `/api/detect` route.
 */

export const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB
export const MAX_FILE_SIZE_LABEL = "10 MB";

export const ALLOWED_MIME_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
] as const;

export const ALLOWED_EXTENSIONS = [".jpg", ".jpeg", ".png", ".webp"] as const;

/** Default slider value shown to the user. */
export const DEFAULT_CONFIDENCE_THRESHOLD = 0.25;

/**
 * Low confidence threshold sent to the Ultralytics endpoint so the user can
 * drag the UI slider below 0.25 without re-uploading the image.
 */
export const API_REQUEST_CONFIDENCE = 0.05;

export interface BoundingBox {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

export interface Detection {
  id: string;
  classId: number;
  label: string;
  confidence: number;
  box: BoundingBox;
}

export interface DetectApiResponse {
  detections: Detection[];
  /** [height, width] reported by the Ultralytics endpoint, if available. */
  imageShape: [number, number] | null;
  /** Inference duration in milliseconds, if reported by the endpoint. */
  inferenceTimeMs: number | null;
}

export interface DetectApiError {
  error: string;
}

/**
 * Validates an uploaded image file's size, MIME type, and file extension.
 * Returns a human-readable error message, or `null` if the file is valid.
 */
export function validateImageFile(file: {
  name: string;
  type: string;
  size: number;
}): string | null {
  if (!file || file.size === 0) {
    return "The selected file is empty. Please choose a valid image.";
  }

  if (file.size > MAX_FILE_SIZE_BYTES) {
    const sizeMb = (file.size / (1024 * 1024)).toFixed(1);
    return `File is too large (${sizeMb} MB). Maximum allowed size is ${MAX_FILE_SIZE_LABEL}.`;
  }

  const lowerName = (file.name || "").toLowerCase();
  const hasAllowedExtension = ALLOWED_EXTENSIONS.some((ext) =>
    lowerName.endsWith(ext)
  );
  const normalizedType = (file.type || "").toLowerCase();
  const hasAllowedMime = (ALLOWED_MIME_TYPES as readonly string[]).includes(
    normalizedType
  );

  // If the browser/client supplies a MIME type, require it to be allowed.
  // If MIME type is empty, fall back to the file extension check.
  if (normalizedType) {
    if (!hasAllowedMime) {
      return "Unsupported file type. Please upload a JPG, PNG, or WEBP image.";
    }
    if (lowerName.includes(".") && !hasAllowedExtension) {
      return "Unsupported file extension. Please upload a .jpg, .png, or .webp image.";
    }
  } else if (!hasAllowedExtension) {
    return "Unsupported file type. Please upload a JPG, PNG, or WEBP image.";
  }

  return null;
}

/**
 * Server-side magic-byte check to confirm the binary header actually matches
 * JPEG, PNG, or WEBP (prevents renamed non-image files from being forwarded).
 */
export function hasValidImageMagicBytes(bytes: Uint8Array): boolean {
  if (bytes.length < 12) return false;

  // JPEG: FF D8 FF
  const isJpeg = bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  if (isJpeg) return true;

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  const isPng =
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a;
  if (isPng) return true;

  // WEBP: "RIFF" .... "WEBP"
  const isWebp =
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50;
  return isWebp;
}
