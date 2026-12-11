import type { Department, TicketChannel, TicketFolder, TicketPriority, TicketStatus } from "@/lib/api";

// Deal-pipeline stage label/pill colours shown per row in the mailbox list
// (mirrors the Deal pipeline progress bar in TicketDetailPanel.tsx) — lets
// the list show at a glance where each conversation stands without opening
// it, matching the reference Email Inbox design's "Unanswered"/"Answered"
// pill, extended to all five pipeline stages.
export const STATUS_LABEL: Record<TicketStatus, string> = {
  OPEN: "Unanswered",
  ANSWERED: "Answered",
  QUOTATION_SENT: "Quotation Sent",
  FOLLOW_UP: "Follow-up",
  DEAL_CLOSED: "Deal Closed",
};

export const STATUS_PILL_STYLE: Record<TicketStatus, { background: string; color: string }> = {
  OPEN: { background: "#fdf1dc", color: "#8a5806" },
  ANSWERED: { background: "#e6f6ea", color: "#1e7d34" },
  QUOTATION_SENT: { background: "#ede9fe", color: "#6d28d9" },
  FOLLOW_UP: { background: "#fef3c7", color: "#92400e" },
  DEAL_CLOSED: { background: "#d1fae5", color: "#047857" },
};

// Colour/label maps mirror the legacy runtime's CHANCOL/CHANTAG/DESKCOL objects
// (frontend/src/lib/legacy/runtime.js), re-keyed onto the backend's actual enum
// values (TicketChannel/Department) instead of the legacy demo's free-text strings.

export const CHANNEL_LABEL: Record<TicketChannel, string> = {
  EMAIL: "Email",
  WHATSAPP: "WhatsApp",
  WEB_FORM: "Web form",
  PHONE: "Phone",
  CHAT: "Live chat",
};

export const CHANNEL_COLOUR: Record<TicketChannel, string> = {
  WHATSAPP: "#25a85a",
  EMAIL: "#6b7a90",
  WEB_FORM: "#1d4ed8",
  PHONE: "#0e7c8c",
  CHAT: "#7c3aed",
};

export const CHANNEL_TAG_CLASS: Record<TicketChannel, string> = {
  WHATSAPP: "t-green",
  EMAIL: "t-cyan",
  WEB_FORM: "t-blue",
  PHONE: "t-grey",
  CHAT: "t-blue",
};

export const DESK_LABEL: Record<Department, string> = {
  SALES: "Sales",
  MARKETING: "Marketing",
  SUPPORT: "Support",
  PROCESSING: "Processing",
  SHIPPING: "Shipping",
  PHARMACY: "Pharmacy",
  QUALITY: "Quality",
  ACCOUNTS: "Accounts",
  LEGAL: "Legal",
  HR_ADMIN: "HR & admin",
  DIGITAL: "Digital marketing",
  DESIGN: "Design",
  WAREHOUSE: "Warehouse",
  SOURCING: "Sourcing",
  IT: "IT & systems",
};

export const DESK_COLOUR: Record<Department, string> = {
  SALES: "#2E8FE8",
  MARKETING: "#8B5CF6",
  DIGITAL: "#3B1E9E",
  DESIGN: "#F4705E",
  SUPPORT: "#0E7C8C",
  PROCESSING: "#5B34C9",
  SHIPPING: "#14908C",
  WAREHOUSE: "#0B6E6B",
  SOURCING: "#37B44A",
  PHARMACY: "#29CFD6",
  QUALITY: "#1E7D34",
  ACCOUNTS: "#1565C0",
  LEGAL: "#3E5C9A",
  HR_ADMIN: "#1B3C8F",
  IT: "#E8412B",
};

export const PRIORITY_LABEL: Record<TicketPriority, string> = {
  LOW: "Low",
  NORMAL: "Normal",
  HIGH: "High",
  URGENT: "Urgent",
};

export const PRIORITY_TAG_CLASS: Record<TicketPriority, string> = {
  LOW: "t-grey",
  NORMAL: "t-blue",
  HIGH: "t-amber",
  URGENT: "t-red",
};

// Folder tabs shown in the mailbar — mirrors the legacy FOLDERS map, limited to
// the folders the backend's TicketFolder enum actually models. "starred" isn't
// a backend folder (it's a boolean flag on any non-trash ticket), so it's
// handled as a client-side view toggle layered on top of whichever folder is
// selected, rather than its own server-side folder value.
export const FOLDER_TABS: { key: TicketFolder; label: string }[] = [
  { key: "INBOX", label: "Inbox" },
  { key: "SENT", label: "Sent" },
  { key: "SPAM", label: "Spam" },
  { key: "DRAFTS", label: "Drafts" },
  { key: "TRASH", label: "Trash" },
  { key: "CLOSED", label: "Closed" },
];

// Lighten/darken a hex colour by `amt` (-1..1) — ported from the legacy
// runtime's shade() helper so desk/label chip tinting matches exactly.
export function shade(hex: string, amt: number): string {
  const n = parseInt(hex.slice(1), 16);
  let r = (n >> 16) & 255;
  let g = (n >> 8) & 255;
  let b = n & 255;
  r = Math.round(r + (amt < 0 ? r * amt : (255 - r) * amt));
  g = Math.round(g + (amt < 0 ? g * amt : (255 - g) * amt));
  b = Math.round(b + (amt < 0 ? b * amt : (255 - b) * amt));
  return "#" + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1);
}

export function formatRelativeTime(iso: string): string {
  const d = new Date(iso);
  const now = new Date();
  const sameDay = d.toDateString() === now.toDateString();
  if (sameDay) {
    return d.toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" });
  }
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  if (d.toDateString() === yesterday.toDateString()) return "Yest.";
  return d.toLocaleDateString(undefined, { day: "2-digit", month: "short" });
}
