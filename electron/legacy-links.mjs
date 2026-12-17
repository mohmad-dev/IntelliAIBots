/** Schemes the app registers. Links made before the rename (chat links, pairing, Cloud) still say openmausbot://. */
export const LINK_SCHEMES = ["intelliai", "openmausbot"];

const LEGACY_PREFIX = "openmausbot://";

/** The intelliai:// form of a pre-rename openmausbot:// link; anything else as it came. */
export function currentLink(value) {
  return typeof value === "string" && value.startsWith(LEGACY_PREFIX) ? `intelliai://${value.slice(LEGACY_PREFIX.length)}` : value;
}

export function currentLinks(commandLine) {
  return Array.isArray(commandLine) ? commandLine.map(currentLink) : commandLine;
}
