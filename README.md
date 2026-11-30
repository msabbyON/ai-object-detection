# AI Object Detection

A responsive Next.js (App Router) and Tailwind CSS web application for running object detection on uploaded or camera-captured photos using a deployed Ultralytics Platform YOLO model. Built as a university course project and deployed on Vercel.

**Live Demo:** [ai-object-detection-ivory.vercel.app](https://ai-object-detection-ivory.vercel.app)

**Android App (APK):** [Download ai-object-detection.apk](https://github.com/msabbyON/ai-object-detection/releases/latest/download/ai-object-detection.apk)

## Features

- **Image Upload & Drag-and-Drop**: Upload `.jpg`, `.jpeg`, `.png`, or `.webp` images up to 10 MB.
- **Camera Capture**: Take a photo directly from your phone or webcam via the browser camera modal (supports switching front/back cameras).
- **Secure Server-Side Inference**: All requests go through the Next.js `/api/detect` route, keeping your Ultralytics API key strictly on the server.
- **Interactive Canvas Overlay**: Renders bounding boxes, dynamic class labels from the API response, and confidence percentages at full image resolution.
- **Live Confidence Threshold Slider**: Filter detections in real time (default `0.25`, adjustable from `0.05` to `0.95` with quick presets) without re-sending the image.
- **Results Summary, Copy JSON & PNG Download**: View detection counts, per-class summary badges, confidence bars, inference time, copy detections as JSON, and download the annotated image as a PNG.
- **Client & Server Validation**: Validates file type, file extension, file size (max 10 MB), and binary image headers, with clear error messages.
- **Privacy-First**: Uploaded images are processed in memory and never logged or stored.

## How It Works

1. The user uploads an image or captures a photo with the device camera.
2. The browser sends the image (`multipart/form-data`) to the Next.js API route `POST /api/detect`.
3. `/api/detect` validates the image, attaches the server-only `ULTRALYTICS_API_KEY` (`Authorization: Bearer ...`), and forwards the request to `ULTRALYTICS_ENDPOINT_URL`.
4. The returned bounding boxes, class labels, and confidence scores are drawn onto an HTML5 `<canvas>` over the image and filtered interactively by the confidence threshold slider.

## Tech Stack

- **Framework**: Next.js (App Router) with TypeScript
- **Styling**: Tailwind CSS
- **Inference Backend**: Ultralytics Platform Deployed Endpoint (`/predict`)
- **Hosting**: Vercel

## Environment Variables

Create a `.env.local` file in the project root (see `.env.example`). **Never commit `.env.local` or expose these values to the browser.**

| Variable | Description |
| :--- | :--- |
| `ULTRALYTICS_API_KEY` | Your Ultralytics Platform API key (`Bearer` token for the server route). |
| `ULTRALYTICS_ENDPOINT_URL` | Your deployed Ultralytics Platform `/predict` endpoint URL. |

## Setup & Running Locally

1. **Clone the repository**

   ```bash
   git clone https://github.com/msabbyON/ai-object-detection.git
   cd ai-object-detection
   ```

2. **Install dependencies**

   ```bash
   npm install
   ```

3. **Configure environment variables**

   Copy `.env.example` to `.env.local` and fill in your credentials (without quotes):

   ```bash
   # macOS / Linux
   cp .env.example .env.local
   ```

   ```powershell
   # Windows PowerShell
   Copy-Item .env.example .env.local
   ```

4. **Start the development server**

   ```bash
   npm run dev
   ```

   Open [http://localhost:3000](http://localhost:3000) in your browser.

5. **Run checks**

   ```bash
   npm run lint
   npm run typecheck
   ```

## Deploying on Vercel

1. Push this repository to GitHub (`main` branch).
2. Import the project in the [Vercel Dashboard](https://vercel.com/new).
3. In **Project Settings → Environment Variables**, add both `ULTRALYTICS_API_KEY` and `ULTRALYTICS_ENDPOINT_URL` (ensure **Production** is checked, and do not wrap values in quotes).
4. Click **Deploy**.
   - *Note*: If you add or update environment variables after an initial deployment, go to **Deployments → `...` → Redeploy** so the live serverless route picks them up.

## Project Structure

- `src/app/page.tsx` — Page layout with header, detection workspace, "How it works" section, and footer.
- `src/app/api/detect/route.ts` — Server-side API route that validates uploads and calls the Ultralytics endpoint.
- `src/app/api/health/route.ts` — Server readiness check reporting whether environment variables are configured.
- `src/components/DetectionWorkspace.tsx` — Upload/drag-and-drop, confidence slider, results panel, and download controls.
- `src/components/CameraModal.tsx` — Browser camera capture modal using `getUserMedia`.
- `src/lib/validation.ts` — Shared client/server file validation rules and TypeScript types.
- `src/lib/canvas.ts` — HTML5 canvas rendering for bounding boxes, labels, and confidence scores.
