"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { CameraModal } from "@/components/CameraModal";
import { drawDetectionsOnCanvas, getClassColor } from "@/lib/canvas";
import {
  DEFAULT_CONFIDENCE_THRESHOLD,
  DetectApiError,
  DetectApiResponse,
  Detection,
  MAX_FILE_SIZE_LABEL,
  validateImageFile,
} from "@/lib/validation";

/**
 * Interactive workspace handling image upload, device camera capture,
 * server-side inference via `/api/detect`, confidence threshold filtering,
 * canvas bounding-box rendering, results listing, and PNG download.
 */
export function DetectionWorkspace() {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const loadedImageRef = useRef<HTMLImageElement | null>(null);

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isCameraOpen, setIsCameraOpen] = useState(false);

  const [isDetecting, setIsDetecting] = useState(false);
  const [hasDetected, setHasDetected] = useState(false);
  const [detections, setDetections] = useState<Detection[]>([]);
  const [imageShape, setImageShape] = useState<[number, number] | null>(null);
  const [inferenceTimeMs, setInferenceTimeMs] = useState<number | null>(null);

  const [confidenceThreshold, setConfidenceThreshold] = useState<number>(
    DEFAULT_CONFIDENCE_THRESHOLD
  );
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [copiedResults, setCopiedResults] = useState(false);

  // Filter detections on the client whenever the threshold slider moves.
  const filteredDetections = useMemo(
    () => detections.filter((d) => d.confidence >= confidenceThreshold),
    [detections, confidenceThreshold]
  );

  // Group filtered detections by class label for quick summary counts.
  const classBreakdown = useMemo(() => {
    const counts = new Map<string, number>();
    for (const item of filteredDetections) {
      counts.set(item.label, (counts.get(item.label) ?? 0) + 1);
    }
    return Array.from(counts.entries()).sort((a, b) => b[1] - a[1]);
  }, [filteredDetections]);

  // Revoke the object URL when it changes or when the component unmounts.
  useEffect(() => {
    if (!previewUrl) return;
    return () => {
      URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  // Load the selected image into an HTMLImageElement and draw it on the canvas.
  useEffect(() => {
    if (!previewUrl) return;

    let cancelled = false;
    const img = new Image();
    img.onload = () => {
      if (cancelled) return;
      loadedImageRef.current = img;
      if (canvasRef.current) {
        drawDetectionsOnCanvas(
          canvasRef.current,
          img,
          detections,
          imageShape,
          confidenceThreshold
        );
      }
    };
    img.onerror = () => {
      if (!cancelled) {
        setErrorMessage(
          "Could not decode this image file. Please try another JPG, PNG, or WEBP photo."
        );
      }
    };
    img.src = previewUrl;

    return () => {
      cancelled = true;
    };
  }, [previewUrl, detections, imageShape, confidenceThreshold]);

  function handleFileSelection(file: File | null) {
    if (!file) return;

    const validationError = validateImageFile(file);
    if (validationError) {
      setErrorMessage(validationError);
      return;
    }

    setErrorMessage(null);
    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
    setDetections([]);
    setImageShape(null);
    setInferenceTimeMs(null);
    setHasDetected(false);
  }

  function handleClear() {
    setSelectedFile(null);
    setPreviewUrl(null);
    loadedImageRef.current = null;
    setDetections([]);
    setImageShape(null);
    setInferenceTimeMs(null);
    setHasDetected(false);
    setErrorMessage(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  }

  async function handleDetect() {
    if (!selectedFile) {
      setErrorMessage(
        "Please select or capture an image before running detection."
      );
      return;
    }

    const validationError = validateImageFile(selectedFile);
    if (validationError) {
      setErrorMessage(validationError);
      return;
    }

    setErrorMessage(null);
    setIsDetecting(true);

    try {
      const formData = new FormData();
      formData.append("file", selectedFile);

      const response = await fetch("/api/detect", {
        method: "POST",
        body: formData,
      });

      const data = (await response.json()) as DetectApiResponse | DetectApiError;

      if (!response.ok) {
        const message =
          "error" in data && data.error
            ? data.error
            : `Detection request failed (HTTP ${response.status}).`;
        setErrorMessage(message);
        return;
      }

      const result = data as DetectApiResponse;
      setDetections(result.detections);
      setImageShape(result.imageShape);
      setInferenceTimeMs(result.inferenceTimeMs);
      setHasDetected(true);
    } catch {
      setErrorMessage(
        "Network error while contacting the detection API. Please check your connection and try again."
      );
    } finally {
      setIsDetecting(false);
    }
  }

  function handleDownloadAnnotatedImage() {
    const canvas = canvasRef.current;
    if (!canvas || !selectedFile) {
      setErrorMessage("No annotated image is available to download yet.");
      return;
    }

    const baseName = selectedFile.name.replace(/\.[^.]+$/, "") || "image";
    const fileName = `${baseName}-detected.png`;

    // Use native Android WebView bridge when running inside the Android APK.
    const androidBridge = (
      window as unknown as {
        AndroidDownloader?: {
          saveBase64Image?: (dataUrl: string, name: string) => void;
        };
      }
    ).AndroidDownloader;

    if (androidBridge?.saveBase64Image) {
      try {
        const dataUrl = canvas.toDataURL("image/png");
        androidBridge.saveBase64Image(dataUrl, fileName);
        return;
      } catch {
        // Fall through to standard browser download if bridge fails.
      }
    }

    canvas.toBlob((blob) => {
      if (!blob) {
        setErrorMessage("Could not export the annotated image.");
        return;
      }
      const downloadUrl = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = downloadUrl;
      link.download = fileName;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(downloadUrl);
    }, "image/png");
  }

  async function handleCopyResults() {
    if (!hasDetected || filteredDetections.length === 0) return;
    try {
      await navigator.clipboard.writeText(
        JSON.stringify(
          filteredDetections.map(({ label, confidence, box }) => ({
            label,
            confidence: Number(confidence.toFixed(4)),
            box,
          })),
          null,
          2
        )
      );
      setCopiedResults(true);
      setTimeout(() => setCopiedResults(false), 2000);
    } catch {
      setErrorMessage("Could not copy detection results to clipboard.");
    }
  }

  const formattedFileSize = selectedFile
    ? selectedFile.size >= 1024 * 1024
      ? `${(selectedFile.size / (1024 * 1024)).toFixed(2)} MB`
      : `${Math.round(selectedFile.size / 1024)} KB`
    : null;

  return (
    <section className="space-y-6">
      {/* Error Alert */}
      {errorMessage && (
        <div
          role="alert"
          className="flex items-start justify-between gap-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-900 dark:border-rose-900/60 dark:bg-rose-950/50 dark:text-rose-200"
        >
          <div className="flex items-start gap-2.5">
            <span className="mt-0.5 font-bold text-rose-600 dark:text-rose-400">
              !
            </span>
            <p>{errorMessage}</p>
          </div>
          <button
            type="button"
            onClick={() => setErrorMessage(null)}
            className="shrink-0 rounded-md px-2 py-0.5 text-xs font-medium text-rose-700 hover:bg-rose-100 dark:text-rose-300 dark:hover:bg-rose-900/60"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Upload & Camera Controls Card */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6 dark:border-slate-800 dark:bg-slate-900">
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setIsDragging(false);
            const droppedFile = e.dataTransfer.files?.[0] ?? null;
            handleFileSelection(droppedFile);
          }}
          onClick={() => fileInputRef.current?.click()}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              fileInputRef.current?.click();
            }
          }}
          className={`flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed px-4 py-8 text-center transition ${
            isDragging
              ? "border-blue-500 bg-blue-50/70 dark:bg-blue-950/30"
              : "border-slate-300 bg-slate-50/60 hover:border-blue-400 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-950/40 dark:hover:border-blue-500"
          }`}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0] ?? null;
              handleFileSelection(file);
            }}
          />
          <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-blue-100 text-blue-600 dark:bg-blue-950 dark:text-blue-400">
            <svg
              className="h-6 w-6"
              fill="none"
              stroke="currentColor"
              strokeWidth={1.8}
              viewBox="0 0 24 24"
              aria-hidden="true"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M12 16V4m0 0-4 4m4-4 4 4M4 16v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2"
              />
            </svg>
          </div>
          <p className="text-sm font-semibold text-slate-900 sm:text-base dark:text-slate-100">
            Click to upload an image or drag and drop
          </p>
          <p className="mt-1 text-xs text-slate-500 sm:text-sm dark:text-slate-400">
            Supports JPG, PNG, and WEBP up to {MAX_FILE_SIZE_LABEL}
          </p>
        </div>

        {/* Action Buttons Row */}
        <div className="mt-4 flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => setIsCameraOpen(true)}
              className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-800 transition hover:bg-slate-50 sm:flex-initial dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
            >
              <svg
                className="h-4 w-4"
                fill="none"
                stroke="currentColor"
                strokeWidth={2}
                viewBox="0 0 24 24"
                aria-hidden="true"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M3 9a2 2 0 0 1 2-2h2l1.5-2h7L17 7h2a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V9Z"
                />
                <circle cx="12" cy="13" r="3.5" />
              </svg>
              Take photo
            </button>

            {selectedFile && (
              <button
                type="button"
                onClick={handleClear}
                className="min-h-[44px] rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-medium text-slate-600 transition hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                Clear
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={handleDetect}
            disabled={isDetecting}
            className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-6 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
          >
            {isDetecting ? (
              <>
                <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                Detecting objects...
              </>
            ) : (
              "Detect"
            )}
          </button>
        </div>

        {selectedFile && (
          <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
            <span className="font-medium text-slate-700 dark:text-slate-200">
              Selected:
            </span>
            <span className="truncate max-w-xs sm:max-w-md">
              {selectedFile.name}
            </span>
            <span>({formattedFileSize})</span>
          </div>
        )}
      </div>

      {/* Main Canvas + Results Grid */}
      {previewUrl && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          {/* Annotated Canvas Column */}
          <div className="space-y-4 lg:col-span-2">
            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-slate-950/5 p-3 shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <div className="relative flex items-center justify-center overflow-hidden rounded-xl bg-slate-100 dark:bg-slate-950">
                <canvas
                  ref={canvasRef}
                  className="h-auto max-h-[58vh] w-full object-contain sm:max-h-[600px]"
                />
                {isDetecting && (
                  <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-slate-950/55 px-4 text-center text-white backdrop-blur-[2px]">
                    <span className="h-8 w-8 animate-spin rounded-full border-3 border-white/30 border-t-white" />
                    <p className="text-sm font-medium">
                      Running AI object detection...
                    </p>
                    <p className="text-xs text-slate-200">
                      First request may take a few extra seconds while the model
                      endpoint wakes up.
                    </p>
                  </div>
                )}
              </div>

              <div className="mt-3 flex flex-wrap items-center justify-between gap-3 px-1">
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {hasDetected
                    ? "Bounding boxes update automatically when you adjust the confidence slider."
                    : 'Click "Detect" above to run object detection on this photo.'}
                </p>
                <button
                  type="button"
                  onClick={handleDownloadAnnotatedImage}
                  disabled={!hasDetected || isDetecting}
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-800 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
                >
                  <svg
                    className="h-4 w-4"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth={2}
                    viewBox="0 0 24 24"
                    aria-hidden="true"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M12 4v12m0 0-4-4m4 4 4-4M4 18h16"
                    />
                  </svg>
                  Download annotated image
                </button>
              </div>
            </div>
          </div>

          {/* Controls & Results Panel Column */}
          <aside className="space-y-4">
            {/* Confidence Slider Card */}
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-center justify-between">
                <label
                  htmlFor="confidence-slider"
                  className="text-sm font-semibold text-slate-900 dark:text-slate-100"
                >
                  Confidence Threshold
                </label>
                <span className="rounded-md bg-blue-50 px-2 py-0.5 font-mono text-xs font-semibold text-blue-700 dark:bg-blue-950 dark:text-blue-300">
                  {confidenceThreshold.toFixed(2)} (
                  {Math.round(confidenceThreshold * 100)}%)
                </span>
              </div>
              <input
                id="confidence-slider"
                type="range"
                min={0.05}
                max={0.95}
                step={0.01}
                value={confidenceThreshold}
                onChange={(e) => setConfidenceThreshold(Number(e.target.value))}
                className="mt-3 w-full cursor-pointer accent-blue-600"
              />
              <div className="mt-1 flex justify-between text-[11px] text-slate-400">
                <span>5% (more boxes)</span>
                <span>50%</span>
                <span>95% (strict)</span>
              </div>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {[0.1, 0.25, 0.5, 0.75].map((preset) => {
                  const isActive = Math.abs(confidenceThreshold - preset) < 0.005;
                  return (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setConfidenceThreshold(preset)}
                      className={`rounded-lg px-2.5 py-1 text-xs font-medium transition ${
                        isActive
                          ? "bg-blue-600 text-white"
                          : "bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
                      }`}
                    >
                      {Math.round(preset * 100)}%
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Detection Summary & List Card */}
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3 dark:border-slate-800">
                <div>
                  <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    Detection Results
                  </h2>
                  {inferenceTimeMs !== null && (
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Inference time: {inferenceTimeMs} ms
                    </p>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  {hasDetected && filteredDetections.length > 0 && (
                    <button
                      type="button"
                      onClick={handleCopyResults}
                      className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-600 transition hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                    >
                      {copiedResults ? "Copied!" : "Copy JSON"}
                    </button>
                  )}
                  <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-800 dark:bg-slate-800 dark:text-slate-200">
                    {filteredDetections.length}{" "}
                    {filteredDetections.length === 1 ? "object" : "objects"}
                  </span>
                </div>
              </div>

              {!hasDetected ? (
                <p className="py-6 text-center text-sm text-slate-500 dark:text-slate-400">
                  Run detection to view detected objects and confidence scores.
                </p>
              ) : filteredDetections.length === 0 ? (
                <p className="py-6 text-center text-sm text-slate-500 dark:text-slate-400">
                  No objects found above{" "}
                  {Math.round(confidenceThreshold * 100)}% confidence. Try
                  lowering the threshold slider.
                </p>
              ) : (
                <>
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {classBreakdown.map(([label, count]) => (
                      <span
                        key={label}
                        className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-xs font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                      >
                        <span
                          className="h-2 w-2 rounded-full"
                          style={{ backgroundColor: getClassColor(label) }}
                        />
                        <span className="capitalize">{label}</span>
                        <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
                          ×{count}
                        </span>
                      </span>
                    ))}
                  </div>
                  <ul className="mt-3 max-h-[380px] space-y-2.5 overflow-y-auto pr-1">
                  {filteredDetections.map((item) => {
                    const color = getClassColor(item.label);
                    const pct = (item.confidence * 100).toFixed(1);
                    return (
                      <li
                        key={item.id}
                        className="rounded-xl border border-slate-100 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-950/50"
                      >
                        <div className="flex items-center justify-between gap-2 text-sm">
                          <div className="flex items-center gap-2 font-medium text-slate-900 dark:text-slate-100">
                            <span
                              className="h-3 w-3 shrink-0 rounded-full"
                              style={{ backgroundColor: color }}
                            />
                            <span className="capitalize">{item.label}</span>
                          </div>
                          <span className="font-mono text-xs font-semibold text-slate-700 dark:text-slate-300">
                            {pct}%
                          </span>
                        </div>
                        <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                          <div
                            className="h-full rounded-full transition-all"
                            style={{
                              width: `${Math.min(100, item.confidence * 100)}%`,
                              backgroundColor: color,
                            }}
                          />
                        </div>
                      </li>
                    );
                  })}
                  </ul>
                </>
              )}
            </div>
          </aside>
        </div>
      )}

      <CameraModal
        isOpen={isCameraOpen}
        onClose={() => setIsCameraOpen(false)}
        onCapture={(file) => handleFileSelection(file)}
      />
    </section>
  );
}
