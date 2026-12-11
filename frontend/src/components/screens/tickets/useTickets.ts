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
  type TicketStatus,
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

// Any code that changes ticket data from *outside* this hook's own mutations
// (right now: Gmail sync, run from the Inbox screen) dispatches this event to
// tell every currently-mounted mailbox to quietly reload — without needing a
// prop/context wired through the component tree, and without remounting the
// component (which was the previous fix: forcing a `key` change on
// <TicketsScreen>, which fully tears down and rebuilds the whole mailbox,
// showing its loading state again on every single sync).
const TICKETS_CHANGED_EVENT = "aglc:tickets-changed";

export function notifyTicketsChanged() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(TICKETS_CHANGED_EVENT));
  }
}

// How often to silently re-check for new mail/changes while a mailbox is
// open, so Gmail sync elsewhere (or another tab/device) shows up here without
// the user needing to do anything — mirrors how Gmail's own web client keeps
// your inbox live.
const AUTO_REFRESH_MS = 30_000;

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
  // Deal pipeline stage filter — backs the mailbox's All/New/Unanswered
  // chips + "All statuses" dropdown. Kept separate from TicketFilters (which
  // only ever touched channel/priority/unread/attachment) since this one
  // maps onto the `status` enum, not a plain boolean/enum-of-the-same-shape.
  const [status, setStatus] = useState<TicketStatus | "">("");

  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [total, setTotal] = useState(0);
  const [folderCounts, setFolderCounts] = useState<Record<string, number>>({});
  const [labels, setLabels] = useState<Label[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshToken, setRefreshToken] = useState(0);
  // Separate from refreshToken: bumped by the auto-refresh timer and by the
  // cross-component "tickets changed elsewhere" event (Gmail sync), neither
  // of which should flash the "Loading tickets…" row over an already-visible
  // list — only an explicit refresh() call (after an action *this* mailbox
  // took, e.g. closing the detail panel) or a folder/filter/search change
  // should do that.
  const [silentToken, setSilentToken] = useState(0);

  const refresh = useCallback(() => setRefreshToken((n) => n + 1), []);
  // Use instead of refresh() whenever the list is already visible/about to
  // become visible again (e.g. closing the detail panel via "Back to list")
  // and just needs up-to-date data — never a "Loading tickets…" flash. Same
  // underlying fetch as the silent background poll, just triggered on demand.
  const refreshSilently = useCallback(() => setSilentToken((n) => n + 1), []);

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
        status: status || undefined,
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
  }, [folder, page, q, filters, labelId, status, refreshToken]);

  // Silent background refresh: re-fetches the current page without touching
  // `loading`/`error`, so an already-rendered list is updated in place
  // (new/changed rows appear, nothing flashes or disappears). Triggered by
  // the periodic timer below and by notifyTicketsChanged() from elsewhere in
  // the app (Gmail sync).
  useEffect(() => {
    if (silentToken === 0) return; // skip on mount; the main effect above already fetches
    let cancelled = false;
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
        status: status || undefined,
      })
      .then((res) => {
        if (cancelled) return;
        setTickets(res.items ?? []);
        setTotal(res.total ?? 0);
      })
      .catch(() => {
        // Silent refreshes fail silently — the user already has a working
        // list on screen; surfacing a transient network error here would be
        // more disruptive than just trying again next cycle.
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [silentToken]);

  // Periodic poll while a mailbox is mounted, so new mail (synced by Gmail,
  // another tab, or another teammate) appears without the user doing anything.
  useEffect(() => {
    const id = setInterval(() => setSilentToken((n) => n + 1), AUTO_REFRESH_MS);
    return () => clearInterval(id);
  }, []);

  // Cross-component signal: something outside this hook changed ticket data
  // (Gmail sync button on the Inbox screen) — refresh quietly instead of the
  // old approach of remounting the whole mailbox component.
  useEffect(() => {
    const handler = () => setSilentToken((n) => n + 1);
    window.addEventListener(TICKETS_CHANGED_EVENT, handler);
    return () => window.removeEventListener(TICKETS_CHANGED_EVENT, handler);
  }, []);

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
  }, [refreshToken, silentToken]);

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
  }, [refreshToken, silentToken]);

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
  const setStatusAndReset = useCallback((s: TicketStatus | "") => {
    setStatus(s);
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
    status,
    setStatus: setStatusAndReset,
    tickets,
    total,
    folderCounts,
    labels,
    loading,
    error,
    refresh,
    refreshSilently,
    pageSize: PAGE_SIZE,
  };
}
