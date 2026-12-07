"use client";

import { useCallback, useEffect, useState } from "react";
import {
  ticketsApi,
  labelsApi,
  type Ticket,
  type Label,
  type TicketFolder,
  type TicketChannel,
  type TicketPriority,
} from "@/lib/api";

export interface TicketFilters {
  channel: TicketChannel | "";
  priority: TicketPriority | "";
  unreadOnly: boolean;
  hasAttachment: boolean;
}

export const EMPTY_FILTERS: TicketFilters = {
  channel: "",
  priority: "",
  unreadOnly: false,
  hasAttachment: false,
};

const PAGE_SIZE = 25;

/**
 * Owns all server state for the Tickets (Service Desk) screen: the current
 * page of tickets for the active folder/search/filters, the per-folder
 * counts for the mailbar chip badges, and the label list. Replaces the
 * legacy runtime's in-memory `S.tickets` + `visible()`/`renderList()` pair
 * with real paginated queries against the backend.
 */
export function useTickets() {
  const [folder, setFolder] = useState<TicketFolder>("INBOX");
  const [page, setPage] = useState(1);
  const [q, setQ] = useState("");
  const [filters, setFilters] = useState<TicketFilters>(EMPTY_FILTERS);
  const [labelId, setLabelId] = useState<string | undefined>(undefined);

  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [total, setTotal] = useState(0);
  const [folderCounts, setFolderCounts] = useState<Record<string, number>>({});
  const [labels, setLabels] = useState<Label[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshToken, setRefreshToken] = useState(0);

  const refresh = useCallback(() => setRefreshToken((n) => n + 1), []);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);

    ticketsApi
      .list({
        page,
        pageSize: PAGE_SIZE,
        q: q || undefined,
        folder,
        channel: filters.channel || undefined,
        priority: filters.priority || undefined,
        unreadOnly: filters.unreadOnly || undefined,
        hasAttachment: filters.hasAttachment || undefined,
        labelId,
      })
      .then((res) => {
        if (cancelled) return;
        // Defense in depth: guarantee `tickets` is always an array even if a
        // future backend/client change regresses the pagination envelope
        // again (see http-client.ts's reconstruction of Paginated<T> from
        // the { data, meta } wire format) — the UI should never crash on
        // `.length`/`.map` over this value.
        setTickets(res.items ?? []);
        setTotal(res.total ?? 0);
      })
      .catch((e) => {
        if (!cancelled) setError(e instanceof Error ? e.message : "Failed to load tickets");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [folder, page, q, filters, labelId, refreshToken]);

  useEffect(() => {
    let cancelled = false;
    ticketsApi
      .folderCounts()
      .then((counts) => {
        if (!cancelled) setFolderCounts(counts as unknown as Record<string, number>);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [refreshToken]);

  useEffect(() => {
    let cancelled = false;
    labelsApi
      .list()
      .then((ls) => {
        if (!cancelled) setLabels(ls);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [refreshToken]);

  // Any folder/filter/search change resets back to page 1 — mirrors the
  // legacy runtime clamping PAGE when the visible row count shrinks.
  const setFolderAndReset = useCallback((f: TicketFolder | string) => {
    setFolder(f as TicketFolder);
    setPage(1);
  }, []);
  const setQAndReset = useCallback((value: string) => {
    setQ(value);
    setPage(1);
  }, []);
  const setFiltersAndReset = useCallback((f: TicketFilters) => {
    setFilters(f);
    setPage(1);
  }, []);
  const setLabelIdAndReset = useCallback((id: string | undefined) => {
    setLabelId(id);
    setPage(1);
  }, []);

  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return {
    folder,
    setFolder: setFolderAndReset,
    page,
    setPage,
    pages,
    q,
    setQ: setQAndReset,
    filters,
    setFilters: setFiltersAndReset,
    labelId,
    setLabelId: setLabelIdAndReset,
    tickets,
    total,
    folderCounts,
    labels,
    loading,
    error,
    refresh,
    pageSize: PAGE_SIZE,
  };
}
