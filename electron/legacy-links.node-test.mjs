import assert from "node:assert/strict";
import test from "node:test";

import { chatLinkFromCommandLine } from "./chat-link.mjs";
import { isCloudDeepLink } from "./cloud-entry.mjs";
import { currentLink, currentLinks } from "./legacy-links.mjs";

test("pre-rename openmausbot:// links open as their intelliai:// form", () => {
  assert.equal(currentLink("openmausbot://cloud"), "intelliai://cloud");
  assert.equal(isCloudDeepLink(currentLink("openmausbot://cloud")), true);
  const thread = "openmausbot://thread/2633ea27-cc9d-4690-97bf-aca853eca4c6?bot=1f72ec75-821b-44a5-a7a3-93ff64276c7d";
  assert.notEqual(chatLinkFromCommandLine(currentLinks(["C:\\IntelliAI.exe", "--flag", thread])), null);
});

test("anything else passes through untouched, so the parsers still refuse what they refused", () => {
  for (const value of ["intelliai://cloud", "OPENMAUSBOT://cloud", " openmausbot://cloud", "https://openmausbot://cloud", "openmausbot:cloud", "", null, 42]) {
    assert.equal(currentLink(value), value);
  }
  assert.equal(currentLinks(undefined), undefined);
});
