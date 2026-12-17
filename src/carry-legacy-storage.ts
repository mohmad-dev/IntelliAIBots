import { carryOverLegacyStorageKeys } from "./lib/legacy-storage-keys";

try {
  carryOverLegacyStorageKeys(window.localStorage);
} catch {
  // Storage can be blocked or full; the app then starts with default settings.
}
