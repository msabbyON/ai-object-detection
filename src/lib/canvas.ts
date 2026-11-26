import { Detection } from "@/lib/validation";

/**
 * Distinct, high-contrast colors used for bounding boxes and matching result badges.
 */
const CLASS_PALETTE = [
  "#2563eb", // blue
  "#16a34a", // green
  "#ea580c", // orange
  "#9333ea", // purple
  "#db2777", // pink
  "#0891b2", // cyan
  "#ca8a04", // amber
  "#dc2626", // red
  "#4f46e5", // indigo
  "#0d9488", // teal
];

/**
 * Picks a deterministic color for a given class label so the bounding box on
 * the canvas and the item in the results list share the exact same color.
 */
export function getClassColor(label: string): string {
  let hash = 0;
  for (let i = 0; i < label.length; i += 1) {
    hash = (hash * 31 + label.charCodeAt(i)) >>> 0;
  }
  return CLASS_PALETTE[hash % CLASS_PALETTE.length];
}

/**
 * Draws the source image onto the HTML canvas at its full natural resolution,
 * then overlays bounding boxes, class names, and confidence percentages for
 * all detections meeting `confidenceThreshold`.
 */
export function drawDetectionsOnCanvas(
  canvas: HTMLCanvasElement,
  image: HTMLImageElement,
  detections: Detection[],
  imageShape: [number, number] | null,
  confidenceThreshold: number
): void {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const width = image.naturalWidth || image.width;
  const height = image.naturalHeight || image.height;
  if (!width || !height) return;

  canvas.width = width;
  canvas.height = height;

  // Draw the base image cleanly at full resolution.
  ctx.clearRect(0, 0, width, height);
  ctx.drawImage(image, 0, 0, width, height);

  // Scale coordinates if the endpoint returned a different [height, width].
  const shapeHeight = imageShape?.[0] && imageShape[0] > 0 ? imageShape[0] : height;
  const shapeWidth = imageShape?.[1] && imageShape[1] > 0 ? imageShape[1] : width;
  const scaleX = width / shapeWidth;
  const scaleY = height / shapeHeight;

  // Scale box stroke and label text proportionally to image dimensions.
  const baseDimension = Math.max(width, height);
  const lineWidth = Math.max(2, Math.min(6, Math.round(baseDimension / 320)));
  const fontSize = Math.max(13, Math.min(28, Math.round(baseDimension / 42)));
  const paddingX = Math.round(fontSize * 0.45);
  const paddingY = Math.round(fontSize * 0.28);

  ctx.font = `600 ${fontSize}px system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif`;
  ctx.textBaseline = "top";

  const visibleDetections = detections.filter(
    (d) => d.confidence >= confidenceThreshold
  );

  for (const detection of visibleDetections) {
    const color = getClassColor(detection.label);

    const x1 = Math.max(0, detection.box.x1 * scaleX);
    const y1 = Math.max(0, detection.box.y1 * scaleY);
    const x2 = Math.min(width, detection.box.x2 * scaleX);
    const y2 = Math.min(height, detection.box.y2 * scaleY);

    const boxWidth = Math.max(1, x2 - x1);
    const boxHeight = Math.max(1, y2 - y1);

    // Subtle translucent fill inside the bounding box.
    ctx.save();
    ctx.globalAlpha = 0.12;
    ctx.fillStyle = color;
    ctx.fillRect(x1, y1, boxWidth, boxHeight);
    ctx.restore();

    // Crisp bounding box outline.
    ctx.lineWidth = lineWidth;
    ctx.strokeStyle = color;
    ctx.strokeRect(x1, y1, boxWidth, boxHeight);

    // Label pill text: "<class name> <percent>%"
    const percent = Math.round(detection.confidence * 100);
    const labelText = `${detection.label} ${percent}%`;
    const textMetrics = ctx.measureText(labelText);
    const pillWidth = Math.ceil(textMetrics.width + paddingX * 2);
    const pillHeight = Math.ceil(fontSize + paddingY * 2);

    // Keep the label pill inside the canvas edges.
    const pillX = Math.max(0, Math.min(x1, width - pillWidth));
    const pillY = y1 >= pillHeight ? y1 - pillHeight : y1;

    ctx.fillStyle = color;
    ctx.fillRect(pillX, pillY, pillWidth, pillHeight);

    ctx.fillStyle = "#ffffff";
    ctx.fillText(labelText, pillX + paddingX, pillY + paddingY);
  }
}
