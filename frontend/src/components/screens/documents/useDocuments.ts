"use client";

import { useCallback, useEffect, useState } from "react";
import { documentsApi, type CommercialDocument, type CommercialDocType } from "@/lib/api";

const PAGE_SIZE = 10;

/**
 * Owns the live server state for a document list of one type (Proforma
 * Invoices on the Finance/Accounts screen, or Purchase Orders on the
 * Purchasing/Sales screen) — the generated-document equivalent of
 * useCustomerAccounts.ts, backed by /documents?type=....
 */
export function useDocuments(type: CommercialDocType) {
  const [page, setPage] = useState(1);
  const [query, setQueryState] = useState("");
  const [items, setItems] = useState<CommercialDocument[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshToken, setRefreshToken] = useState(0);

  const refresh = useCallback(() => setRefreshToken((n) => n + 1), []);

  // Typing a new search always goes back to the first page of results.
  const setQuery = useCallback((value: string) => {
    setQueryState(value);
    setPage(1);
  }, []);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    documentsApi
      .list({ type, page, pageSize: PAGE_SIZE, q: query.trim() || undefined })
      .then((res) => {
        if (cancelled) return;
        setItems(res.items ?? []);
        setTotal(res.total ?? 0);
      })
      .catch((e) => {
        if (!cancelled) setError(e instanceof Error ? e.message : "Failed to load documents");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [type, page, query, refreshToken]);

  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return { page, setPage, query, setQuery, pages, items, total, loading, error, refresh, pageSize: PAGE_SIZE };
}
