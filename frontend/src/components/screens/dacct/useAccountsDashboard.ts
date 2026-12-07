"use client";

import { useCallback, useEffect, useState } from "react";
import { ordersApi, ticketsApi, type Order, type Ticket } from "@/lib/api";

export interface AccountsKpis {
  invoicesToRaise: number;
  overdueReceivables: number;
  paymentsToReconcile: number;
}

// Parses the legacy demo's free-text Order.value strings (e.g. "$412,000",
// "412000") into a number for summing — the backend models value as a
// nullable string (no fixed currency/decimal format was ever enforced in
// the original data), so this is a best-effort parse rather than a strict one.
function parseValue(value: string | null): number {
  if (!value) return 0;
  const n = parseFloat(value.replace(/[^0-9.]/g, ""));
  return Number.isNaN(n) ? 0 : n;
}

/**
 * Owns the live server state for the Accounts team dashboard (dacct screen):
 * real order-payment KPIs ("Invoices to raise" = AWAITING_PAYMENT orders,
 * "Overdue receivables" = sum of OVERDUE order values, "Payments to
 * reconcile" = PART_PAID orders) and the real Accounts desk inbox (tickets
 * with desk=ACCOUNTS) — replacing the legacy demo's hard-coded 14/$214K/9/34d
 * figures and static inbox rows. "Cash collected" (a fixed historical
 * chart), "Who is carrying what" and "Attendance today" stay static — none
 * has a backing API yet (no payment-ledger or attendance module exists on
 * the backend).
 */
export function useAccountsDashboard() {
  const [orders, setOrders] = useState<Order[]>([]);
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
      ordersApi.list(),
      ticketsApi.list({ desk: "ACCOUNTS", folder: "INBOX", page: 1, pageSize: 5 }),
    ])
      .then(([o, t]) => {
        if (cancelled) return;
        setOrders(o);
        setInbox(t.items ?? []);
        setInboxTotal(t.total ?? 0);
      })
      .catch((e) => {
        if (!cancelled) setError(e instanceof Error ? e.message : "Failed to load the accounts desk");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [refreshToken]);

  const invoicesToRaise = orders.filter((o) => o.payment === "AWAITING_PAYMENT").length;
  const overdueOrders = orders.filter((o) => o.payment === "OVERDUE");
  const overdueReceivables = overdueOrders.reduce((sum, o) => sum + parseValue(o.value), 0);
  const paymentsToReconcile = orders.filter((o) => o.payment === "PART_PAID").length;

  const kpis: AccountsKpis = { invoicesToRaise, overdueReceivables, paymentsToReconcile };

  return { kpis, inbox, inboxTotal, loading, error, refresh };
}
