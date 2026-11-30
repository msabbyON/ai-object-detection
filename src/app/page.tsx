import { DetectionWorkspace } from "@/components/DetectionWorkspace";

const ANDROID_APK_URL =
  "https://github.com/msabbyON/ai-object-detection/releases/latest/download/ai-object-detection.apk";

export default function HomePage() {
  return (
    <div className="flex min-h-dvh flex-col bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      {/* Sticky, safe-area aware header for Android phones & desktop */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/90 pt-[env(safe-area-inset-top)] backdrop-blur-md dark:border-slate-800 dark:bg-slate-900/90">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6 sm:py-4">
          <div className="flex min-w-0 items-center gap-3">
            {/* Project Brand Logo */}
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-b from-blue-700 to-blue-600 shadow-sm ring-1 ring-blue-500/30">
              <svg
                className="h-7 w-7"
                viewBox="0 0 64 64"
                fill="none"
                aria-hidden="true"
              >
                <path
                  d="M14 24V16.5A2.5 2.5 0 0 1 16.5 14H24M14 40v7.5A2.5 2.5 0 0 0 16.5 50H24M40 14h7.5A2.5 2.5 0 0 1 50 16.5V24M40 50h7.5A2.5 2.5 0 0 0 50 47.5V40"
                  stroke="#FFFFFF"
                  strokeWidth="4.4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <circle cx="32" cy="32" r="10" stroke="#38BDF8" strokeWidth="3.2" />
                <circle cx="32" cy="32" r="4.8" fill="#FFFFFF" />
                <circle cx="41" cy="23" r="2.4" fill="#FACC15" />
              </svg>
            </div>
            <div className="min-w-0">
              <h1 className="truncate text-base font-bold tracking-tight sm:text-xl">
                AI Object Detection
              </h1>
              <p className="truncate text-[11px] text-slate-500 sm:text-xs dark:text-slate-400">
                University Course Project · Ultralytics YOLO
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <a
              href={ANDROID_APK_URL}
              download="ai-object-detection.apk"
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-emerald-500 sm:px-3.5 sm:text-sm"
              title="Download Android APK"
            >
              <svg
                className="h-4 w-4 shrink-0"
                fill="none"
                stroke="currentColor"
                strokeWidth={2}
                viewBox="0 0 24 24"
                aria-hidden="true"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M12 4v11m0 0-4-4m4 4 4-4M5 19h14"
                />
              </svg>
              <span className="hidden xs:inline sm:inline">Android APK</span>
              <span className="sm:hidden">APK</span>
            </a>

            <a
              href="#how-it-works"
              className="hidden rounded-lg px-3 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-100 hover:text-slate-900 sm:inline-block dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
            >
              How it works
            </a>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto w-full max-w-6xl flex-1 space-y-8 px-4 py-5 sm:space-y-12 sm:px-6 sm:py-8">
        <div className="max-w-2xl space-y-1.5 sm:space-y-2">
          <h2 className="text-xl font-bold tracking-tight sm:text-3xl">
            Detect objects in any photo
          </h2>
          <p className="text-sm text-slate-600 sm:text-base dark:text-slate-400">
            Upload a JPG, PNG, or WEBP image—or capture one with your
            camera—and inspect bounding boxes, class labels, and confidence
            scores returned by the trained YOLO model.
          </p>
        </div>

        <DetectionWorkspace />

        {/* How it works section */}
        <section
          id="how-it-works"
          className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-8 dark:border-slate-800 dark:bg-slate-900"
        >
          <h2 className="text-lg font-bold tracking-tight sm:text-xl">
            How it works
          </h2>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            End-to-end architecture from photo upload to annotated canvas output.
          </p>

          <div className="mt-5 grid grid-cols-1 gap-4 sm:mt-6 sm:gap-5 md:grid-cols-3">
            <div className="rounded-xl border border-slate-100 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950/60">
              <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-blue-600 text-xs font-bold text-white">
                1
              </span>
              <h3 className="mt-3 text-sm font-semibold">
                Upload or capture a photo
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                Choose a JPG, PNG, or WEBP image up to 10 MB, or take a picture
                directly with your device camera.
              </p>
            </div>

            <div className="rounded-xl border border-slate-100 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950/60">
              <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-blue-600 text-xs font-bold text-white">
                2
              </span>
              <h3 className="mt-3 text-sm font-semibold">
                Secure server-side inference
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                The Next.js <code className="font-mono">/api/detect</code> route
                validates the file and forwards it to the Ultralytics Platform
                endpoint without exposing the API key to the browser.
              </p>
            </div>

            <div className="rounded-xl border border-slate-100 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950/60">
              <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-blue-600 text-xs font-bold text-white">
                3
              </span>
              <h3 className="mt-3 text-sm font-semibold">
                Filter & download results
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                Bounding boxes and labels render on an HTML5 canvas. Adjust the
                confidence threshold slider in real time and download the
                annotated PNG.
              </p>
            </div>
          </div>
        </section>
      </main>

      {/* Footer with bottom safe-area padding for Android gesture bars */}
      <footer className="border-t border-slate-200 bg-white/70 py-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] text-center text-xs text-slate-500 dark:border-slate-800 dark:bg-slate-900/70 dark:text-slate-400">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 px-4 sm:flex-row sm:px-6">
          <p>
            AI Object Detection · Built with Next.js, Tailwind CSS &amp;
            Ultralytics Platform
          </p>
          <p>
            Privacy: Uploaded images are processed in memory and never stored or
            logged.
          </p>
        </div>
      </footer>
    </div>
  );
}
