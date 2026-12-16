import { describe, expect, it } from "vitest";

import { loadRunOn, runOnSchema } from "./run-on.ts";

describe("where a routine runs", () => {
  it("keeps \"maus\" on the wire and on disk, as older phones, team files and backups expect", () => {
    expect(runOnSchema.parse("maus")).toBe("maus");
    expect(runOnSchema.parse("cloud")).toBe("cloud");
    expect(loadRunOn("maus")).toBe("maus");
  });

  it("reads \"intelliai\", which builds from the rename briefly wrote, as \"maus\"", () => {
    expect(runOnSchema.parse("intelliai")).toBe("maus");
    expect(loadRunOn("intelliai")).toBe("maus");
  });

  it("refuses anything else on input, and loads a missing value as this computer", () => {
    expect(runOnSchema.safeParse("box").success).toBe(false);
    expect(loadRunOn(undefined)).toBe("maus");
  });
});
