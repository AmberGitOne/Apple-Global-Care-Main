"use client";

import { useCallback, useEffect, useState } from "react";
import {
  customerAccountsApi,
  type CustomerAccount,
  type CustomerAccountKpis,
  type CustomerAccountStatus,
} from "@/lib/api";

const PAGE_SIZE = 25;
const EMPTY_KPIS: CustomerAccountKpis = {
  activeAccounts: 0,
  creditExposure: 0,
  overLimit: 0,
  licenceRenewalsDue: 0,
};

/**
 * Owns all server state for the Customers (customer accounts) screen: the
 * current page of accounts for the active search/status filter, and the
 * dashboard KPI row (active accounts, credit exposure, over-limit, licence
 * renewals due). Replaces the legacy demo's static accounts.html table with
 * real paginated queries against /customer-accounts.
 */
export function useCustomerAccounts() {
  const [page, setPage] = useState(1);
  const [q, setQ] = useState("");
  const [status, setStatus] = useState<CustomerAccountStatus | "">("");

  const [accounts, setAccounts] = useState<CustomerAccount[]>([]);
  const [total, setTotal] = useState(0);
  const [kpis, setKpis] = useState<CustomerAccountKpis>(EMPTY_KPIS);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshToken, setRefreshToken] = useState(0);

  const refresh = useCallback(() => setRefreshToken((n) => n + 1), []);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    customerAccountsApi
      .list({ page, pageSize: PAGE_SIZE, q: q || undefined, status: status || undefined })
      .then((res) => {
        if (cancelled) return;
        setAccounts(res.items ?? []);
        setTotal(res.total ?? 0);
      })
      .catch((e) => {
        if (!cancelled) setError(e instanceof Error ? e.message : "Failed to load accounts");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [page, q, status, refreshToken]);

  useEffect(() => {
    let cancelled = false;
    customerAccountsApi
      .kpis()
      .then((k) => {
        if (!cancelled) setKpis(k);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [refreshToken]);

  const setQAndReset = useCallback((value: string) => {
    setQ(value);
    setPage(1);
  }, []);
  const setStatusAndReset = useCallback((value: CustomerAccountStatus | "") => {
    setStatus(value);
    setPage(1);
  }, []);

  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return {
    page,
    setPage,
    pages,
    q,
    setQ: setQAndReset,
    status,
    setStatus: setStatusAndReset,
    accounts,
    total,
    kpis,
    loading,
    error,
    refresh,
    pageSize: PAGE_SIZE,
  };
}
