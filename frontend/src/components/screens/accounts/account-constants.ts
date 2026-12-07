import type { CustomerAccountStatus, LicenceStatus } from "@/lib/api";

export const STATUS_LABEL: Record<CustomerAccountStatus, string> = {
  ACTIVE: "Active",
  OVER_LIMIT: "Over limit",
  ONBOARDING: "Pending",
  SUSPENDED: "Suspended",
};

export const STATUS_TAG_CLASS: Record<CustomerAccountStatus, string> = {
  ACTIVE: "t-green",
  OVER_LIMIT: "t-red",
  ONBOARDING: "t-grey",
  SUSPENDED: "t-grey",
};

export const LICENCE_LABEL: Record<LicenceStatus, string> = {
  VERIFIED: "Verified",
  RENEWAL_DUE: "Renewal due",
  EXPIRED: "Expired",
  NOT_REQUIRED: "Not required",
};

export const LICENCE_TAG_CLASS: Record<LicenceStatus, string> = {
  VERIFIED: "t-green",
  RENEWAL_DUE: "t-amber",
  EXPIRED: "t-red",
  NOT_REQUIRED: "t-grey",
};

// Account types offered in the add/edit form — mirrors the legacy accounts.html
// demo table's own Type column values (Hospital, Distributor, Clinic, NGO,
// Pharmacy, Insurer), kept as free text on the backend (no enum) since the
// original data wasn't constrained to a fixed list either.
export const ACCOUNT_TYPES = ["Hospital", "Distributor", "Clinic", "Pharmacy", "NGO", "Insurer", "Government"];

export function formatCurrency(value: number): string {
  if (value >= 1_000_000) return `$${(value / 1_000_000).toFixed(2)}M`;
  if (value >= 1_000) return `$${Math.round(value / 1000)}K`;
  return `$${value.toFixed(0)}`;
}
