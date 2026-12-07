"use client";

import { useCallback, useEffect, useState } from "react";
import { ticketsApi, quotesApi, type Ticket, type Quote } from "@/lib/api";

export interface SalesKpis {
  openOpportunities: number;
  quotesAwaitingDecision: number;
  wonThisMonthPct: number;
}

/**
 * Owns the live server state for the Sales team dashboard (dsales screen):
 * real quote counts (for the "Quotes awaiting a decision"/"Won this month"
 * KPIs) and the real Sales desk inbox (tickets with desk=SALES), replacing
 * the legacy demo's hard-coded 46/$4.24M/37/38% figures and static inbox
 * rows. "Who is carrying what" and "Attendance today" stay static — neither
 * has a backing API (no owner-workload or attendance/sign-in module exists
 * on the backend yet).
 */
export function useSalesDashboard() {
  const [quotes, setQuotes] = useState<Quote[]>([]);
  const [inbox, setInbox] = useState<Ticket[]>([]);
  const [inboxTotal, setInboxTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshToken, setRefreshToken] = useState(0);

  const refresh = useCallback(() => setRefreshToken((n) => n + 1), []);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    Promise.all([
      quotesApi.list(),
      ticketsApi.list({ desk: "SALES", folder: "INBOX", page: 1, pageSize: 5 }),
    ])
      .then(([q, t]) => {
        if (cancelled) return;
        setQuotes(q);
        setInbox(t.items ?? []);
        setInboxTotal(t.total ?? 0);
      })
      .catch((e) => {
        if (!cancelled) setError(e instanceof Error ? e.message : "Failed to load the sales desk");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [refreshToken]);

  const sent = quotes.filter((q) => q.status !== "DRAFT").length;
  const awaitingDecision = quotes.filter((q) => q.status === "SENT").length;
  const accepted = quotes.filter((q) => q.status === "ACCEPTED").length;
  const wonPct = sent > 0 ? Math.round((accepted / sent) * 100) : 0;

  const kpis: SalesKpis = {
    openOpportunities: sent,
    quotesAwaitingDecision: awaitingDecision,
    wonThisMonthPct: wonPct,
  };

  return { kpis, inbox, inboxTotal, loading, error, refresh };
}
