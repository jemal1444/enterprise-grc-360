import type { Metadata, Viewport } from "next";
import "./globals.css";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export const metadata: Metadata = {
  title: "Hijra Bank Technology GRC",
  description:
    "Unified technology governance, risk, compliance, cybersecurity, and internal audit platform for Hijra Bank.",
  openGraph: {
    title: "Hijra Bank Technology GRC",
    description:
      "Unified technology governance, risk, compliance, cybersecurity, and internal audit platform for Hijra Bank.",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body suppressHydrationWarning>{children}</body>
    </html>
  );
}
