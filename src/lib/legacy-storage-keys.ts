const LEGACY_PREFIX = "openmausbot.";
const PREFIX = "intelliai.";
export const CARRIED_MARKER = "intelliai.legacyStorageCarried.v1";

/** Copies settings saved under the pre-rename `openmausbot.` names to their `intelliai.` names, once per profile. A
 * value already saved under the new name wins. The old keys stay, so an older copy of the app run again still sees
 * them. */
export function carryOverLegacyStorageKeys(storage: Storage): void {
  if (storage.getItem(CARRIED_MARKER) !== null) return;
  const legacyKeys: string[] = [];
  for (let index = 0; index < storage.length; index += 1) {
    const key = storage.key(index);
    if (key?.startsWith(LEGACY_PREFIX)) legacyKeys.push(key);
  }
  for (const key of legacyKeys) {
    const renamed = PREFIX + key.slice(LEGACY_PREFIX.length);
    const value = storage.getItem(key);
    if (value !== null && storage.getItem(renamed) === null) storage.setItem(renamed, value);
  }
  storage.setItem(CARRIED_MARKER, "1");
}
