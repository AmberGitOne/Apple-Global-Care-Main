import type { MouseEvent } from "react";

/**
 * The legacy runtime (extracted/script-1.js) installs one global
 * `document.addEventListener("click", ...)` listener that drives *all* of
 * the original app's behaviour: `[data-go]` navigation, `[data-deskinbox]`
 * folder switches, and — critically — a catch-all `genericAction()` that
 * treats *any* other `.act`/`.btn` element as a trigger to pop open its own
 * "add a row built from this table's column headers" dialog (or page a
 * ticket list for literal "‹"/"›" labels, etc).
 *
 * Every live (API-backed) React screen/component that renders its own
 * `.act`/`.btn` elements with a real `onClick` — and no `data-go` attribute,
 * since that's reserved for actual legacy navigation — needs to stop those
 * clicks from reaching that listener, or the legacy runtime's generic
 * fallback fires *in addition to* the real React handler (see the "New
 * Purchase Order" bug this fixed: a second, unrelated Order/Supplier/
 * Created/Total/Status popup appeared on top of the real form and wrote a
 * fake row straight into the table's DOM).
 *
 * This can't be a blanket `stopPropagation()` on every click inside a live
 * screen, though: some of those same screens (e.g. AccountsScreen's
 * Products/Customers/Price book/Stock tabs) still rely on real `[data-go]`
 * elements whose clicks *must* reach the legacy router's own (separate)
 * listener to work. So this only stops propagation when the click did NOT
 * land on a `[data-go]` or `[data-deskinbox]` element — i.e. exactly the
 * clicks that would otherwise fall into `genericAction()`'s catch-all.
 *
 * Usage: spread or call from the root element's onClick of any live screen
 * or modal, e.g. `<div className="card" onClick={stopGenericAction}>`.
 */
export function stopGenericAction(e: MouseEvent): void {
  const target = e.target as HTMLElement;
  if (target.closest("[data-go], [data-deskinbox]")) return;
  e.stopPropagation();
  // React 17+ attaches listeners to the root container, so stopPropagation()
  // on the synthetic event doesn't stop the native event from bubbling to
  // document-level listeners (e.g. the legacy runtime's genericAction catch-all).
  // Stop the native event too so the legacy popup doesn't appear behind our modal.
  if (e.nativeEvent) {
    e.nativeEvent.stopImmediatePropagation();
  }
}
