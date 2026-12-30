/**
 * Saves the app on the device so it works with the network off, and asks the browser to keep our data.
 * A new version downloads quietly and takes over once every window of the app has been closed.
 * If the browser refuses either one, play carries on as normal.
 */
export function keepOffline(): void {
  // While developing, a saved copy would hide changes.
  if (!import.meta.env.PROD) return
  void saveApp()
  void keepData()
}

/** Installs the service worker, which holds the saved copy of the app. */
async function saveApp(): Promise<void> {
  try {
    await navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`)
  } catch {
    // Not supported or blocked. The app then needs the network to open.
  }
}

/** Asks the browser not to clear the saved game when it runs low on space. */
async function keepData(): Promise<void> {
  try {
    if (!(await navigator.storage.persisted())) await navigator.storage.persist()
  } catch {
    // Not supported or blocked. The game is still saved as usual.
  }
}
