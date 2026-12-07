import RoutingRulesCard from "./RoutingRulesCard";
import AdminStaticContent from "./AdminStaticContent";

/**
 * Real, API-backed replacement for the legacy "admin" screen (Settings &
 * business rules). Only the "Routing rules & desk targets" card is actually
 * backed by a live module on the backend (routing-rules + sla-targets +
 * settings); everything else on this screen (Roles & permissions,
 * Integration health, Versioning, Validation & continuity, ...) is static
 * demo content in the original with no corresponding backend module, so it's
 * kept exactly as the legacy HTML (via AdminStaticContent) rather than wired
 * to anything. The outer <div class="stack"> wrapper matches the original's
 * exact structure so crm.css's .stack grid/column rules still apply.
 */
export default function AdminScreen() {
  return (
    <div className="stack">
      <RoutingRulesCard />
      <AdminStaticContent />
    </div>
  );
}
