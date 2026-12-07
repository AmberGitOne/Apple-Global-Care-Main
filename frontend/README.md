# Apple Globalcare CRM — Frontend

A pixel-exact Next.js (App Router, TypeScript) port of the original
`AppleGlobalcare-CRM.html` single-file prototype — same look, same 77 screens, same
interactive behaviour, now with real per-screen URLs, static generation, code-splitting,
and a clean, maintainable project structure.

## Getting started

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) — it redirects to `/command`
(Command Centre), the app's home screen.

```bash
npm run build   # production build (static-generates all 77 screens)
npm start       # run the production build
npm run lint    # eslint
```

## Project structure

```
src/
  app/
    layout.tsx           Root layout: fonts, metadata, viewport, global CSS imports
    page.tsx             "/" → redirects to "/command"
    crm.css              The legacy app's own stylesheet, ported verbatim (themes,
                          department colours, every component class) — byte-identical
                          to the original except one inert bug-fix (undefined --grad
                          var) and the next/font variable hookup, neither of which
                          changes anything visually above the 1024px breakpoint.
    responsive.css       Additive-only responsive layer (see below) — every rule is
                          inside a max-width media query, so it never changes how the
                          app looks above 1024px; it only improves small-screen reflow.
    globals.css          A handful of app-level resets layered on top of crm.css
    not-found.tsx         Friendly 404 for unknown screen keys
    [screen]/
      page.tsx            Dynamic route — one real URL per screen (e.g. /tickets,
                           /payroll, /command). Statically generated for all 77 keys
                           via generateStaticParams(), with per-screen <title>/meta.
      loading.tsx          Instant route-level loading skeleton (Suspense boundary)

  components/shell/
    AppShell.tsx          Client component: renders the persistent app shell (rail,
                           topbar, flowbar, mobile nav, all 77 screens) and installs
                           the ported legacy runtime + router scripts exactly once.
    RailContent.tsx        Sidebar navigation (static markup, generated)
    TopbarContent.tsx      Topbar: breadcrumb/title, theme switcher, notifications,
                           "View as" role selector, avatar (static markup, generated)
    FlowBarContent.tsx     The case-flow step bar (static markup, generated)
    MobileNavContent.tsx   Mobile/responsive nav strip, shown <1024px (generated)
    ModalsContent.tsx      Toast + document viewer overlay (generated)
    ScreensHost.tsx        Mounts all 77 <section class="screen" data-screen="..."> 
                           elements from the generated screen HTML map

  hooks/
    useCrmNavigation.ts    Bridges the legacy in-DOM router with the Next.js Router,
                           so every screen has a real, bookmarkable, shareable URL
                           while keeping the original's instant, no-reload switching.
    useCrmTheme.ts         Read/observe/set the active colour theme (deep/ocean/
                           coral/pure) from React.
    useCrmRole.ts          Read/observe/set the active "View as" role from React.

  lib/
    screens-data.ts        AUTO-GENERATED: screen key → inner HTML for all 77 screens
    meta.ts                AUTO-GENERATED: per-screen breadcrumb/title + department
                           colour-key lookup tables
    legacy/
      runtime.js            AUTO-GENERATED: the original business-logic runtime
                            (ticket mailbox, HR, payroll, sourcing, QA, warehouse,
                            cold chain, document viewer, compose window, etc.),
                            ported verbatim and wrapped in an idempotent installer.
      router.js             AUTO-GENERATED: the original routing/theme/role script,
                            ported verbatim with small additive hooks so it can
                            notify React of navigation/theme/role changes.
```

### Why "AUTO-GENERATED" files exist
The legacy prototype is ~9,300 lines in one HTML file: ~530 lines of CSS, ~8,650 lines
of markup across 77 screens, and ~3,800 lines of vanilla JS. To guarantee a byte-exact
visual and behavioural port (rather than risk typos from manual transcription), the
screens, shell markup, CSS, and runtime scripts were extracted and converted into these
files by small Node scripts (kept outside this folder, in `../extracted/`). Don't
hand-edit the generated files — re-run the generators against the original HTML if the
source ever needs to change, or edit the generators themselves to patch behaviour.

## How screen switching still works
Every one of the 77 screens is mounted in the DOM at once (exactly like the original),
each as a `<section class="screen" data-screen="KEY" hidden>`. The ported router script
toggles the `hidden` attribute to "navigate" — no component unmount/remount, no network
round-trip, so switching feels instant, identical to the original. On top of that,
`useCrmNavigation` keeps the browser URL and Next.js router in sync, so screens are now
also real, linkable, bookmarkable, back/forward-capable pages — something the original
single-file app never had.

## Responsiveness
`crm.css` keeps its original single breakpoint (`@media (max-width:1024px)` collapses
the sidebar into `.mobilenav`) completely untouched. On top of that, `responsive.css`
adds a fully-additive layer with no effect above 1024px, and gradually reflows the UI
below it:

| Breakpoint | What changes |
|---|---|
| ≤1024px | Blueprint `.grid4`/`.grid6` step down a column; form inputs forced to 16px (prevents iOS auto-zoom-on-focus) |
| ≤900px  | The 2-column `.stack` grid collapses to 1 column; KPI rows wrap to 2 per line; the two fixed 300px side panels (Rx queue, Admin desk picker) stack above their companion column |
| ≤760px  | Topbar wraps instead of clipping; notifications panel repositions inside the viewport; toolbars/tables that were `nowrap` now scroll horizontally *within their own card* instead of widening the whole page; form fields go full-width; KPI tiles go one-per-row |
| ≤480px  | Tighter paddings/font sizes throughout; the generic form sheet and compose window go edge-to-edge |

The app has no horizontal page scroll at any width and is usable from small phones
through to large desktop monitors, while remaining pixel-identical to the original
HTML file at tablet-landscape size and above.

## Backend
See `../backend/README.md` — the backend will be scaffolded next, once this frontend is
reviewed and approved.

