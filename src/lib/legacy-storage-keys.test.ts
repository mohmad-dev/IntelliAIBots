import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

import { CARRIED_MARKER, carryOverLegacyStorageKeys } from "./legacy-storage-keys";

function memoryStorage(entries: Record<string, string> = {}): Storage {
  const map = new Map(Object.entries(entries));
  return {
    get length() { return map.size; },
    key: (index) => [...map.keys()][index] ?? null,
    getItem: (key) => map.get(key) ?? null,
    setItem: (key, value) => { map.set(key, String(value)); },
    removeItem: (key) => { map.delete(key); },
    clear: () => { map.clear(); },
  };
}

describe("carryOverLegacyStorageKeys", () => {
  it("copies openmausbot.* settings to their intelliai.* names and keeps the old ones", () => {
    const storage = memoryStorage({ "openmausbot.sidebarWidth": "312", "openmausbot.universalPins": "[\"a\"]", "omb.language": "fr" });
    carryOverLegacyStorageKeys(storage);
    expect(storage.getItem("intelliai.sidebarWidth")).toBe("312");
    expect(storage.getItem("intelliai.universalPins")).toBe("[\"a\"]");
    expect(storage.getItem("openmausbot.sidebarWidth")).toBe("312");
    expect(storage.getItem("intelliai.language")).toBeNull();
  });

  it("never overwrites a value already saved under the new name", () => {
    const storage = memoryStorage({ "openmausbot.sidebarWidth": "312", "intelliai.sidebarWidth": "280" });
    carryOverLegacyStorageKeys(storage);
    expect(storage.getItem("intelliai.sidebarWidth")).toBe("280");
  });

  it("runs once, so a setting cleared later does not come back", () => {
    const storage = memoryStorage({ "openmausbot.lastConversation.v1": "c1" });
    carryOverLegacyStorageKeys(storage);
    expect(storage.getItem(CARRIED_MARKER)).not.toBeNull();
    storage.removeItem("intelliai.lastConversation.v1");
    carryOverLegacyStorageKeys(storage);
    expect(storage.getItem("intelliai.lastConversation.v1")).toBeNull();
  });

  it("is the first import of every page, before any module reads a setting", () => {
    for (const entry of ["../main.tsx", "../rail.tsx"]) {
      const firstImport = readFileSync(new URL(entry, import.meta.url), "utf8").split("\n").find((line) => line.startsWith("import "));
      expect(firstImport?.trim(), entry).toBe("import \"./carry-legacy-storage\";");
    }
  });
});
