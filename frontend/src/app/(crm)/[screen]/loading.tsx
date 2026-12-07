// Next.js route-level loader, shown instantly while a screen segment streams in
// (e.g. slow network, first navigation before the client bundle is warm). Mirrors
// the CRM's own look (rail colour, page background) so there's no visual flash.
//
// Note: since AppShell now lives in the parent (crm)/layout.tsx (always
// mounted), this loading state only ever covers the empty page.tsx output
// briefly on a cold navigation — it never replaces the sidebar/topbar/content,
// which stay visible and interactive throughout.
export default function ScreenLoading() {
  return null;
}
