import type { Metadata } from "next";
import "lenis/dist/lenis.css";
import "./globals.css";
import { LegacyPwaCleanup } from "@/components/LegacyPwaCleanup";

export const metadata: Metadata = {
  title: "CrediSafe",
  description:
    "CrediSafe pairs native Android journey telemetry and server-validated driving progress with a separate website account companion.",
  formatDetection: { telephone: false },
  icons: {
    icon: "/brand/favicon.png",
    shortcut: "/brand/favicon.png",
  },
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>
        {children}
        <LegacyPwaCleanup />
      </body>
    </html>
  );
}
