import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SCREEN_KEYS, type ScreenKey } from "@/lib/screens-data";
import { titleFor, crumbFor } from "@/lib/meta";

// Pre-render all 77 known screen routes at build time (static generation — instant,
// cacheable, CDN-friendly navigation with zero server round-trip per screen).
export function generateStaticParams() {
  return SCREEN_KEYS.map((screen) => ({ screen }));
}

type PageProps = { params: Promise<{ screen: string }> };

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { screen } = await params;
  if (!SCREEN_KEYS.includes(screen as ScreenKey)) return {};
  return {
    title: `${titleFor(screen)} · Apple Globalcare CRM`,
    description: `${crumbFor(screen)} — ${titleFor(screen)} — Apple Globalcare CRM.`,
  };
}

// This page intentionally renders nothing visible: the actual app shell
// (sidebar, topbar, all 77 screens, legacy runtime) lives in the parent
// (crm)/layout.tsx so it stays mounted across every navigation instead of
// being torn down and rebuilt on each click (see that layout's comment for
// the full explanation). This file exists only to:
//   1. validate the :screen param (404 on unknown screens), and
//   2. supply per-screen static params + <title>/meta tags for each route.
export default async function ScreenPage({ params }: PageProps) {
  const { screen } = await params;
  if (!SCREEN_KEYS.includes(screen as ScreenKey)) {
    notFound();
  }
  return null;
}
