import { DetectionWorkspace } from "@/components/DetectionWorkspace";

export default function HomePage() {
  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      {/* Header */}
      <header className="border-b border-slate-200 bg-white/80 backdrop-blur-md dark:border-slate-800 dark:bg-slate-900/80">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-600 text-white shadow-sm">
              <svg
                className="h-5 w-5"
                fill="none"
                stroke="currentColor"
                strokeWidth={2}
                viewBox="0 0 24 24"
                aria-hidden="true"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M4 8V6a2 2 0 0 1 2-2h2M4 16v2a2 2 0 0 0 2 2h2m8-16h2a2 2 0 0 1 2 2v2m-4 12h2a2 2 0 0 0 2-2v-2M9 12a3 3 0 1 0 6 0 3 3 0 0 0-6 0Z"
                />
              </svg>
            </div>
            <div>
              <h1 className="text-lg font-bold tracking-tight sm:text-xl">
                AI Object Detection
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                University Course Project · Ultralytics YOLO Deployment
              </p>
            </div>
          </div>

          <a
            href="#how-it-works"
            className="rounded-lg px-3 py-1.5 text-sm font-medium text-slate-600 transition hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
          >
            How it works
          </a>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto w-full max-w-6xl flex-1 space-y-12 px-4 py-8 sm:px-6">
        <div className="max-w-2xl space-y-2">
          <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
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
          className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8 dark:border-slate-800 dark:bg-slate-900"
        >
          <h2 className="text-lg font-bold tracking-tight sm:text-xl">
            How it works
          </h2>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            End-to-end architecture from photo upload to annotated canvas output.
          </p>

          <div className="mt-6 grid grid-cols-1 gap-5 md:grid-cols-3">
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

      {/* Footer */}
      <footer className="border-t border-slate-200 bg-white/70 py-6 text-center text-xs text-slate-500 dark:border-slate-800 dark:bg-slate-900/70 dark:text-slate-400">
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
