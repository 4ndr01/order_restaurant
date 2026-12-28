/** Un unique rafraîchissement à la fois, invalidable avant une mutation.
 * Les réponses tardives ne doivent jamais modifier l'état affiché. */
export function createLiveRequestGate(timeoutMs = 12_000) {
  type Entry = { controller: AbortController; timer: ReturnType<typeof setTimeout> };
  let current: Entry | null = null;
  function invalidate() {
    const entry = current;
    current = null;
    if (entry) {
      clearTimeout(entry.timer);
      entry.controller.abort();
    }
  }
  function start() {
    if (current) return null;
    const controller = new AbortController();
    const entry: Entry = { controller, timer: setTimeout(() => controller.abort(), timeoutMs) };
    current = entry;
    return {
      signal: controller.signal,
      isCurrent: () => current === entry,
      finish: () => {
        clearTimeout(entry.timer);
        if (current === entry) current = null;
      },
    };
  }
  return { start, invalidate };
}
