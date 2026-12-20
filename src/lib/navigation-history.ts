/**
 * Tracks whether the visitor has navigated inside the app during the current page load.
 * Kept in memory on purpose: a full page load (e.g. arriving from a search engine or another site)
 * resets it, so a "Back" button only uses browser history when that history belongs to this site.
 */
let navigatedInApp = false;

export function markInAppNavigation(): void {
  navigatedInApp = true;
}

export function hasInAppHistory(): boolean {
  return navigatedInApp;
}
