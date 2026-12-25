// Keeps the on-screen bag and the real cart in step. Changes are sent one at a
// time (the cart actions read, then write), and once the last one finishes the
// bag is refreshed from the cart, so a refused change can't leave a wrong total.
import type { CartLine } from "@/lib/types";

export interface CartSync {
  /** Queue a cart change. */
  push: (change: () => Promise<unknown>) => Promise<void>;
  /** Re-read the cart, unless changes are still being sent. */
  pull: () => Promise<void>;
}

export function createCartSync(read: () => Promise<CartLine[]>, apply: (lines: CartLine[]) => void): CartSync {
  let pending = 0;
  let version = 0;
  let tail: Promise<unknown> = Promise.resolve();

  async function pull() {
    if (pending > 0) return;
    const mine = ++version;
    try {
      const lines = await read();
      // Skip if something changed while we were reading.
      if (pending === 0 && mine === version) apply(lines);
    } catch {
      // Offline or server error: keep what is on screen.
    }
  }

  function push(change: () => Promise<unknown>) {
    pending++;
    version++;
    const sent = tail.then(change).catch(() => undefined).then(() => { pending--; });
    // Later changes wait for this one to be sent, not for the refresh after it.
    tail = sent;
    return sent.then(pull);
  }

  return { push, pull };
}
