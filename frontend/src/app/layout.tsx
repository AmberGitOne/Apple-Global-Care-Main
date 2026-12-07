import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import "./crm.css";
import "./responsive.css";
import "./globals.css";
import { AuthProvider } from "@/providers/AuthProvider";

// Self-hosted via next/font (zero extra network round-trip, no CLS) — replaces the
// original's <link href="https://fonts.googleapis.com/css2?family=Inter..."> tag.
const inter = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-inter",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Apple Globalcare CRM — module demo",
  description: "Apple Globalcare CRM — internal operations, service desk and supply chain console.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" data-theme="deep" className={inter.variable} suppressHydrationWarning>
      <body>
        <AuthProvider>{children}</AuthProvider>
      </body>
    </html>
  );
}
