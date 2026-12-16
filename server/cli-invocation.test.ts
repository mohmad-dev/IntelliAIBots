import { describe, expect, it } from "vitest";

import { cliCommand, cliPrefix, startedFromNpx } from "./cli-invocation.ts";

describe("cliPrefix", () => {
  it("prints commands the way the CLI was started", () => {
    expect(cliPrefix({}, "/home/me/.npm/_npx/1a2b/node_modules/intelliai/dist-server/intelliai.js"), "never an npx form: the npm name is not ours").toBe("intelliai");
    expect(startedFromNpx("/home/me/.npm/_npx/1a2b/node_modules/intelliai/dist-server/intelliai.js")).toBe(true);
    expect(startedFromNpx("/usr/lib/node_modules/intelliai/dist-server/intelliai.js")).toBe(false);
    expect(cliPrefix({ npm_command: "exec" }, "/repo/node_modules/vitest/vitest.mjs"), "another tool run by npx").toBe("intelliai");
    expect(cliPrefix({ npm_lifecycle_event: "omb" }, "/repo/server/intelliai.ts")).toBe("pnpm omb");
    expect(cliPrefix({ OMB_CLI_PREFIX: "docker compose exec omb intelliai" }, "/app/dist-server/intelliai.js")).toBe("docker compose exec omb intelliai");
    expect(cliPrefix({}, "/usr/lib/node_modules/intelliai/dist-server/intelliai.js")).toBe("intelliai");
    expect(cliCommand("pair", {}, "C:\\Users\\me\\AppData\\Local\\npm-cache\\_npx\\9\\node_modules\\intelliai\\x.js")).toBe("intelliai pair");
  });
});
