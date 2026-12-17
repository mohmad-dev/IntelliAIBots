import { describe, expect, it } from "vitest";

import { defaultSentinelOut, isInside } from "./paths.ts";

describe("sentinel paths", () => {
  it("keeps Sentinel's files in the platform's state folder, outside the data dir", () => {
    expect(defaultSentinelOut("/Users/intelliai/.intelliai", "darwin", "/Users/intelliai", {})).toBe("/Users/intelliai/Library/Application Support/intelliai-sentinel");
    expect(defaultSentinelOut("/home/intelliai/.intelliai", "linux", "/home/intelliai", {})).toBe("/home/intelliai/.local/state/intelliai-sentinel");
    expect(defaultSentinelOut("/home/intelliai/.intelliai", "linux", "/home/intelliai", { XDG_STATE_HOME: "/var/state/intelliai" })).toBe("/var/state/intelliai/intelliai-sentinel");
    // a relative XDG_STATE_HOME is invalid by the spec and ignored
    expect(defaultSentinelOut("/home/intelliai/.intelliai", "linux", "/home/intelliai", { XDG_STATE_HOME: "state" })).toBe("/home/intelliai/.local/state/intelliai-sentinel");
    expect(defaultSentinelOut("C:\\Users\\intelliai\\.intelliai", "win32", "C:\\Users\\intelliai", { LOCALAPPDATA: "D:\\Local" })).toBe("D:\\Local\\intelliai-sentinel");
  });

  it("gives any other data dir its own subfolder, the same one every time", () => {
    const other = defaultSentinelOut("/srv/omb-data", "linux", "/home/intelliai", {});
    expect(other).toMatch(/^\/home\/intelliai\/\.local\/state\/intelliai-sentinel\/data-[0-9a-f]{12}$/);
    expect(defaultSentinelOut("/srv/omb-data", "linux", "/home/intelliai", {})).toBe(other);
    expect(defaultSentinelOut("/srv/omb-data-2", "linux", "/home/intelliai", {})).not.toBe(other);
  });

  it("knows when a folder is inside another", () => {
    expect(isInside("/d/omb/sentinel", "/d/omb", "linux")).toBe(true);
    expect(isInside("/d/omb", "/d/omb", "linux")).toBe(true);
    expect(isInside("/d/omb-sentinel", "/d/omb", "linux")).toBe(false);
    expect(isInside("/d", "/d/omb", "linux")).toBe(false);
    expect(isInside("C:\\d\\omb\\x", "C:\\d\\omb", "win32")).toBe(true);
  });
});
