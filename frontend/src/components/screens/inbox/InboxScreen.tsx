"use client";

import { useCallback, useEffect, useState } from "react";
import { emailApi, ApiError, type EmailAccount } from "@/lib/api";
import { stopGenericAction } from "@/lib/legacy/stop-generic-action";
import TicketsScreen from "@/components/screens/tickets/TicketsScreen";
import { notifyTicketsChanged } from "@/components/screens/tickets/useTickets";

/**
 * Dedicated "Mail Inbox" screen (separate sidebar tab from Service Desk →
 * All Tickets). Adds Gmail account connection/sync management on top of the
 * same real, API-backed mailbox UI from TicketsScreen — kept completely
 * unmodified here (no Gmail/connect code lives inside the Tickets screen
 * itself). Connecting Gmail here populates the same `tickets` table every
 * department's mailbox already reads from, since backend/src/email's
 * syncEmails() creates real Ticket rows per inbound Gmail message.
 */
export default function InboxScreen() {
  const [account, setAccount] = useState<EmailAccount | null>(null);
  const [loadingAccount, setLoadingAccount] = useState(true);
  const [connecting, setConnecting] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [disconnecting, setDisconnecting] = useState(false);
  const [notice, setNotice] = useState<{ kind: "ok" | "error"; text: string } | null>(null);

  const loadAccounts = useCallback(() => {
    setLoadingAccount(true);
    emailApi
      .accounts()
      .then((accs) => setAccount(accs[0] ?? null))
      .catch(() => setAccount(null))
      .finally(() => setLoadingAccount(false));
  }, []);

  useEffect(() => {
    loadAccounts();
  }, [loadAccounts]);

  // After the Google OAuth consent screen redirects back here, backend/src/
  // email/email.controller.ts's /callback appends ?connected=true or
  // ?error=connect_failed to the URL. Pick that up once on mount, then
  // scrub it from the address bar so a refresh doesn't re-trigger it.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("connected") === "true") {
      setNotice({ kind: "ok", text: "Gmail connected successfully." });
      loadAccounts();
      // backend/src/email/email.service.ts's handleCallback() auto-syncs the
      // first page of mail right after connecting, so real messages already
      // exist by the time the browser lands back here — tell the mailbox
      // below to quietly pick them up (no remount, no loading flash — see
      // useTickets.ts's notifyTicketsChanged()).
      notifyTicketsChanged();
      window.history.replaceState(null, "", window.location.pathname);
    } else if (params.get("error") === "connect_failed") {
      setNotice({ kind: "error", text: "Could not connect Gmail. Please try again." });
      window.history.replaceState(null, "", window.location.pathname);
    }
    // Intentionally mount-only: this reads the URL exactly once per page load.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function handleConnect() {
    setConnecting(true);
    setNotice(null);
    try {
      const { authUrl } = await emailApi.connect("/inbox");
      window.location.href = authUrl;
    } catch (e) {
      setNotice({ kind: "error", text: e instanceof ApiError ? e.message : "Could not start Gmail connect." });
      setConnecting(false);
    }
  }

  async function handleSync() {
    setSyncing(true);
    setNotice(null);
    try {
      const res = await emailApi.sync({ maxResults: 50 });
      setNotice({
        kind: "ok",
        text: res.message ?? `Synced ${res.synced} new email${res.synced === 1 ? "" : "s"}.`,
      });
      notifyTicketsChanged();
    } catch (e) {
      setNotice({ kind: "error", text: e instanceof ApiError ? e.message : "Sync failed." });
    } finally {
      setSyncing(false);
    }
  }

  async function handleDisconnect() {
    if (!account) return;
    setDisconnecting(true);
    setNotice(null);
    try {
      await emailApi.disconnect(account.id);
      setAccount(null);
      setNotice({ kind: "ok", text: "Gmail disconnected." });
    } catch (e) {
      setNotice({ kind: "error", text: e instanceof ApiError ? e.message : "Could not disconnect." });
    } finally {
      setDisconnecting(false);
    }
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 12 }} onClick={stopGenericAction}>
      <div className="card">
        <div className="pad" style={{ padding: "16px 20px", display: "flex", flexDirection: "column", gap: 12 }}>
          <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
            <div style={{ fontSize: 18, fontWeight: 700 }}>Mail Inbox</div>
            <div className="dim" style={{ fontSize: 12.5 }}>
              Send and receive Gmail for this workspace without leaving the CRM
            </div>
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 10,
              flexWrap: "wrap",
              background: "#f4f6f9",
              border: "1px solid #e7ecf3",
              borderRadius: 10,
              padding: "10px 14px",
            }}
          >
            <span className="avat" style={account ? { background: "#e8eefc", color: "#1d4ed8" } : undefined}>
              {account ? account.emailAddress.slice(0, 2).toUpperCase() : "G"}
            </span>
            <div style={{ display: "flex", flexDirection: "column" }}>
              <div style={{ fontSize: 13, fontWeight: 600 }}>
                {loadingAccount ? "Checking connection…" : account ? account.emailAddress : "No Gmail connected"}
              </div>
              <div className="dim" style={{ fontSize: 11.5 }}>
                {account
                  ? `Connected ${new Date(account.connectedAt).toLocaleDateString()}`
                  : "Connect your Gmail account to pull real email into this inbox"}
              </div>
            </div>

            <span style={{ marginLeft: "auto", display: "flex", gap: 8 }}>
              {account ? (
                <>
                  <span
                    className="btn sm"
                    style={{ opacity: syncing ? 0.6 : 1, pointerEvents: syncing ? "none" : "auto" }}
                    onClick={handleSync}
                  >
                    {syncing ? "Syncing…" : "Sync now"}
                  </span>
                  <span
                    className="btn sm gh"
                    style={{ opacity: disconnecting ? 0.6 : 1, pointerEvents: disconnecting ? "none" : "auto" }}
                    onClick={handleDisconnect}
                  >
                    {disconnecting ? "Disconnecting…" : "Disconnect"}
                  </span>
                </>
              ) : (
                <span
                  className="btn sm pri"
                  style={{ opacity: connecting ? 0.6 : 1, pointerEvents: connecting ? "none" : "auto" }}
                  onClick={handleConnect}
                >
                  {connecting ? "Redirecting…" : "Connect Gmail"}
                </span>
              )}
            </span>
          </div>

          {notice && (
            <div
              style={{
                fontSize: 12,
                padding: "8px 12px",
                borderRadius: 8,
                background: notice.kind === "ok" ? "#e6f6ea" : "#fbe9e9",
                color: notice.kind === "ok" ? "#1e7d34" : "#9c2c2c",
              }}
            >
              {notice.text}
            </div>
          )}
        </div>
      </div>

      <TicketsScreen />
    </div>
  );
}
