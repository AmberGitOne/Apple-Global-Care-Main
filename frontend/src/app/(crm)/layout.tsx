import AppShell from "@/components/shell/AppShell";
import AuthGuard from "@/components/shell/AuthGuard";

// This layout wraps the (crm) route group, which sits *above* the [screen]
// dynamic segment (app/(crm)/[screen]/page.tsx) rather than inside it.
//
// Why this matters: a layout that lives *inside* a dynamic segment and reads
// its params (e.g. the old app/[screen]/layout.tsx, which did `await params`
// to validate/pass `screen`) gets re-invoked by Next.js on every navigation
// between different values of that param. Even though it's "the same file",
// Next.js treats each navigation as a fresh render of that segment and tears
// down + rebuilds everything inside it — including AppShell and all 77
// pre-mounted <section class="screen"> elements. That's what caused the
// "page flashes correctly for an instant, then goes blank until you click
// again" bug: the legacy runtime's one-time "already installed" guards
// silently skipped re-initializing on the rebuilt DOM, so the freshly
// remounted screen never got shown again.
//
// This layout never touches `params` at all — it has none to read, because
// it's declared one level above the dynamic segment. That makes it
// structurally guaranteed by Next.js to stay mounted across every screen
// navigation, so AppShell (and the legacy runtime it installs once) is a
// true persistent shell, exactly as intended.
export default function CrmLayout({ children }: { children: React.ReactNode }) {
  return (
    <AuthGuard>
      <AppShell />
      {children}
    </AuthGuard>
  );
}
