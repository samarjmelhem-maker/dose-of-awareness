// What it does: keeps a few small things on this device only (the visit notes, the chosen country, sound on or off).
// What it costs: nothing. Nothing here is ever sent anywhere.
// Use: store.get("visit", {}), store.set("visit", value), store.remove("visit"), store.clearAll().
// Where the browser refuses storage (private mode, some frames) the values live in memory until the page closes.

const PREFIX = "drsalma.";

function area(name) {
  try {
    const box = globalThis[name];
    if (!box) return null;
    const probe = PREFIX + "probe";
    box.setItem(probe, "1");
    box.removeItem(probe);
    return box;
  } catch {
    return null;
  }
}

function makeStore(name) {
  const memory = new Map();
  let box; // looked up on first use, so that importing this file touches nothing
  const real = () => (box === undefined ? (box = area(name)) : box);

  return {
    get(key, fallback = null) {
      const k = PREFIX + key;
      try {
        const b = real();
        const raw = b ? b.getItem(k) : memory.has(k) ? memory.get(k) : null;
        if (raw === null || raw === undefined) return fallback;
        return JSON.parse(raw);
      } catch {
        return memory.has(k) ? safeParse(memory.get(k), fallback) : fallback;
      }
    },
    set(key, value) {
      const k = PREFIX + key;
      let raw;
      try {
        raw = JSON.stringify(value);
      } catch {
        return false;
      }
      memory.set(k, raw);
      try {
        const b = real();
        if (b) b.setItem(k, raw);
      } catch {
        /* storage full or refused: the copy in memory is enough */
      }
      return true;
    },
    remove(key) {
      const k = PREFIX + key;
      memory.delete(k);
      try {
        const b = real();
        if (b) b.removeItem(k);
      } catch {
        /* nothing to remove */
      }
    },
    clearAll() {
      memory.clear();
      try {
        const b = real();
        if (!b) return;
        const mine = [];
        for (let i = 0; i < b.length; i++) {
          const k = b.key(i);
          if (k && k.startsWith(PREFIX)) mine.push(k);
        }
        for (const k of mine) b.removeItem(k);
      } catch {
        /* nothing to clear */
      }
    }
  };
}

function safeParse(raw, fallback) {
  try {
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

// Kept on the device until the person clears it.
export const store = makeStore("localStorage");

// Kept for this browser tab only (the answer to the notice before a live conversation).
export const tabStore = makeStore("sessionStorage");
