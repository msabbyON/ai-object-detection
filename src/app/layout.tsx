import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "AI Object Detection",
  description:
    "Upload or capture a photo to detect objects with bounding boxes, labels, and confidence scores using a deployed Ultralytics YOLO model.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col font-sans">{children}</body>
    </html>
  );
}
