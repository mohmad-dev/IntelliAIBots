import { describe, expect, it } from "vitest";

import {
  checkSentinelInstall, launchdPlist, sentinelCommand, sentinelLaunchdPlist, sentinelServicePlan, sentinelSystemdService, sentinelSystemdTimer,
  sentinelUnitCommand, serviceCommand, servicePlan, shippedSentinelCli, systemdUnit, unstableInstallWarning, type ServiceSpec,
} from "./service-unit.ts";

const spec: ServiceSpec = {
  node: "/usr/bin/node",
  script: "/usr/lib/node_modules/intelliai/cli.js",
  serveArgs: ["--port", "8799", "--data-dir", "/home/intelliai/.intelliai", "--domain", "intelliai.example.com", "--no-pair"],
  dataDir: "/home/intelliai/.intelliai",
  user: "intelliai",
  home: "/home/intelliai",
  bindsLowPorts: true,
  label: "agentada",
};

describe("service units", () => {
  it("runs the same serve command, with strip-types only for a checkout", () => {
    expect(serviceCommand(spec)).toEqual(["/usr/bin/node", "/usr/lib/node_modules/intelliai/cli.js", "serve", ...spec.serveArgs]);
    expect(serviceCommand({ ...spec, script: "/srv/IntelliAI/server/intelliai.ts" })[1]).toBe("--experimental-strip-types");
  });

  it("renders a systemd unit that restarts, runs as the user, and grants low ports only for --domain", () => {
    const unit = systemdUnit(spec);
    expect(unit).toContain("Description=IntelliAI (agentada)");
    expect(unit).toContain("User=intelliai");
    expect(unit).toContain("Environment=OMB_DATA_DIR=/home/intelliai/.intelliai");
    expect(unit).toContain("ExecStart=/usr/bin/node /usr/lib/node_modules/intelliai/cli.js serve --port 8799 --data-dir /home/intelliai/.intelliai --domain intelliai.example.com --no-pair");
    expect(unit).toContain("Restart=always");
    expect(unit).toContain("AmbientCapabilities=CAP_NET_BIND_SERVICE");
    expect(unit).toContain("WantedBy=multi-user.target");
    const local = systemdUnit({ ...spec, bindsLowPorts: false, serveArgs: ["--port", "8799", "--data-dir", "/home/intelliai/.intelliai"] });
    expect(local).not.toContain("CAP_NET_BIND_SERVICE");
    expect(systemdUnit({ ...spec, dataDir: "/home/intelliai/My Data", serveArgs: ["--data-dir", "/home/intelliai/My Data"] })).toContain('ExecStart=/usr/bin/node /usr/lib/node_modules/intelliai/cli.js serve --data-dir "/home/intelliai/My Data"');
  });

  it("renders a launchd agent that keeps the server alive and logs under the data dir", () => {
    const plist = launchdPlist({ ...spec, home: "/Users/intelliai", dataDir: "/Users/intelliai/.intelliai" });
    expect(plist).toContain("<string>com.intelliai.serve</string>");
    expect(plist).toContain("<string>/usr/bin/node</string>");
    expect(plist).toContain("<string>serve</string>");
    expect(plist).toContain("<string>intelliai.example.com</string>");
    expect(plist).toContain("<key>KeepAlive</key>");
    expect(plist).toContain("/Users/intelliai/.intelliai/logs/service.log");
    expect(launchdPlist({ ...spec, serveArgs: ["--label", "a & b <c>"] })).toContain("<string>a &amp; b &lt;c&gt;</string>");
  });

  it("refuses to point a service at an npx cache, and knows where each platform's file goes", () => {
    expect(unstableInstallWarning("/home/intelliai/.npm/_npx/abc123/node_modules/intelliai/cli.js")).toMatch(/lasting copy of IntelliAI/);
    expect(unstableInstallWarning("/usr/lib/node_modules/intelliai/cli.js")).toBeNull();
    const linux = servicePlan("linux", "/home/intelliai/.intelliai");
    expect(linux?.installed).toBe("/etc/systemd/system/intelliai.service");
    expect(linux?.activate.join("\n")).toContain("systemctl enable --now intelliai");
    const mac = servicePlan("darwin", "/Users/intelliai/.intelliai", "/Users/intelliai");
    expect(mac?.installed).toBe("/Users/intelliai/Library/LaunchAgents/com.intelliai.serve.plist");
    expect(mac?.activate.join("\n")).toContain("launchctl bootstrap gui/$(id -u)");
    expect(servicePlan("win32", "C:\\x")).toBeNull();
  });

  it("renders Sentinel as a launchd agent on an interval, under its own label, logging outside the data dir", () => {
    const out = "/Users/intelliai/Library/Application Support/intelliai-sentinel";
    const sentinel = { node: "/usr/bin/node", script: "/usr/lib/node_modules/intelliai/cli.js", dataDir: "/Users/intelliai/.intelliai", home: "/Users/intelliai", out };
    expect(sentinelCommand(sentinel)).toEqual(["/usr/bin/node", "/usr/lib/node_modules/intelliai/cli.js", "sentinel", "--once", "--data-dir", "/Users/intelliai/.intelliai", "--out", out]);
    expect(sentinelCommand({ ...sentinel, script: "/srv/IntelliAI/server/intelliai.ts" })[1]).toBe("--experimental-strip-types");
    const plist = sentinelLaunchdPlist(sentinel);
    expect(plist).toContain("<string>com.intelliai.sentinel</string>");
    expect(plist).toContain("<key>StartInterval</key>\n\t<integer>120</integer>");
    expect(plist).toContain("<string>sentinel</string>");
    expect(plist).not.toContain("KeepAlive");
    expect(plist).toContain(`<string>${out}/sentinel.log</string>`);
    expect(plist).not.toContain(".intelliai/logs");
    const mac = sentinelServicePlan("darwin", out, "/Users/intelliai");
    expect(mac?.files).toEqual([{ name: "com.intelliai.sentinel.plist", installed: "/Users/intelliai/Library/LaunchAgents/com.intelliai.sentinel.plist" }]);
    // a path with a space is one argument in the printed commands
    expect(mac?.activate[0]).toBe("mkdir -p /Users/intelliai/Library/LaunchAgents && cp '/Users/intelliai/Library/Application Support/intelliai-sentinel/com.intelliai.sentinel.plist' /Users/intelliai/Library/LaunchAgents/com.intelliai.sentinel.plist");
    expect(mac?.deactivate[0]).toBe("launchctl bootout gui/$(id -u)/com.intelliai.sentinel");
  });

  it("renders Sentinel as a systemd user timer, with no root", () => {
    const sentinel = { node: "/usr/bin/node", script: "/usr/lib/node_modules/intelliai/cli.js", dataDir: "/home/intelliai/My Data", home: "/home/intelliai", out: "/home/intelliai/.local/state/intelliai-sentinel" };
    const unit = sentinelSystemdService(sentinel);
    expect(unit).toContain("Type=oneshot");
    expect(unit).toContain('ExecStart=/usr/bin/node /usr/lib/node_modules/intelliai/cli.js sentinel --once --data-dir "/home/intelliai/My Data" --out /home/intelliai/.local/state/intelliai-sentinel');
    expect(unit).not.toContain("User=");
    expect(sentinelSystemdTimer()).toContain("OnUnitActiveSec=120s");
    expect(sentinelSystemdTimer()).toContain("WantedBy=timers.target");
    const linux = sentinelServicePlan("linux", sentinel.out, "/home/intelliai");
    expect(linux?.files.map((file) => file.installed)).toEqual(["/home/intelliai/.config/systemd/user/intelliai-sentinel.service", "/home/intelliai/.config/systemd/user/intelliai-sentinel.timer"]);
    expect(linux?.activate[0]).toContain("cp /home/intelliai/.local/state/intelliai-sentinel/intelliai-sentinel.service");
    expect(linux?.activate.join("\n")).toContain("systemctl --user enable --now intelliai-sentinel.timer");
    expect(linux?.activate.join("\n")).not.toContain("sudo");
    expect(sentinelServicePlan("win32", "C:\\x")).toBeNull();
  });

  it("finds the CLI the installed desktop app ships, and runs it as Node", () => {
    const app = "/Applications/IntelliAI.app/Contents";
    const present = new Set([`${app}/MacOS/IntelliAI`, `${app}/Resources/server/intelliai.js`]);
    expect(shippedSentinelCli("darwin", "/Users/intelliai", (path) => present.has(path))).toEqual({ node: `${app}/MacOS/IntelliAI`, script: `${app}/Resources/server/intelliai.js` });
    const user = "/Users/intelliai/Applications/IntelliAI.app/Contents";
    expect(shippedSentinelCli("darwin", "/Users/intelliai", (path) => path.startsWith(user))?.script).toBe(`${user}/Resources/server/intelliai.js`);
    expect(shippedSentinelCli("linux", "/home/intelliai", (path) => path.startsWith("/opt/IntelliAI/"))).toEqual({ node: "/opt/IntelliAI/intelliai", script: "/opt/IntelliAI/resources/server/intelliai.js" });
    // an app with its script missing, or one released before Sentinel, is no CLI for it
    expect(shippedSentinelCli("darwin", "/Users/intelliai", (path) => path.endsWith("MacOS/IntelliAI"))).toBeNull();
    expect(shippedSentinelCli("darwin", "/Users/intelliai", (path) => present.has(path), () => false)).toBeNull();
    expect(shippedSentinelCli("win32", "C:\\Users\\intelliai", () => true)).toBeNull();

    const spec = { node: `${app}/MacOS/IntelliAI`, script: `${app}/Resources/server/intelliai.js`, dataDir: "/Users/intelliai/.intelliai", home: "/Users/intelliai", out: "/tmp/s", electronRunAsNode: true };
    expect(sentinelLaunchdPlist(spec)).toContain("<key>ELECTRON_RUN_AS_NODE</key>\n\t\t<string>1</string>");
    expect(sentinelSystemdService(spec)).toContain("Environment=ELECTRON_RUN_AS_NODE=1");
    expect(sentinelLaunchdPlist({ ...spec, electronRunAsNode: false })).not.toContain("ELECTRON_RUN_AS_NODE");
  });

  it("keeps every path one quoted value in the systemd unit, and refuses one no unit can hold", () => {
    const spec = { node: "/usr/bin/node", script: "/srv/omb/cli.js", dataDir: "/home/intelliai/100% $HOME\\", home: "/home/my intelliai", out: "/home/my intelliai/.local/state/intelliai-sentinel" };
    const unit = sentinelSystemdService(spec);
    expect(unit).toContain('Environment="HOME=/home/my intelliai"');
    // % is no specifier, $ no variable, and the trailing backslash no continuation
    expect(unit).toContain('"/home/intelliai/100%% $$HOME\\\\"');
    expect(sentinelUnitCommand(unit)).toEqual({ node: "/usr/bin/node", script: "/srv/omb/cli.js" });
    expect(sentinelUnitCommand(sentinelSystemdService({ ...spec, script: "/srv/100% $x/cli.js" }))?.script).toBe("/srv/100% $x/cli.js");
    for (const bad of ["/home/intelliai\n[Service]\nExecStartPre=/bin/true", "/home/intelliai\r", "/home/\0intelliai"]) {
      expect(() => sentinelSystemdService({ ...spec, home: bad })).toThrow(/line break or NUL/);
      expect(() => sentinelLaunchdPlist({ ...spec, dataDir: bad })).toThrow(/line break or NUL/);
    }
  });

  it("reads back what an installed unit runs, and calls it stale when either path is gone", () => {
    const spec = { node: "/opt/node & co/bin/node", script: "/srv/omb/cli.js", dataDir: "/home/intelliai/My Data", home: "/home/intelliai", out: "/home/intelliai/.local/state/intelliai-sentinel" };
    expect(sentinelUnitCommand(sentinelLaunchdPlist(spec))).toEqual({ node: "/opt/node & co/bin/node", script: "/srv/omb/cli.js" });
    expect(sentinelUnitCommand(sentinelSystemdService(spec))).toEqual({ node: "/opt/node & co/bin/node", script: "/srv/omb/cli.js" });
    expect(sentinelUnitCommand("[Service]\nType=oneshot\n")).toBeNull();

    const unit = "/home/intelliai/.config/systemd/user/intelliai-sentinel.service";
    const timer = "/home/intelliai/.config/systemd/user/intelliai-sentinel.timer";
    const files = new Map([[unit, sentinelSystemdService(spec)]]);
    const fs = (present: string[]) => ({ exists: (path: string) => files.has(path) || present.includes(path), read: (path: string) => files.get(path)! });
    expect(checkSentinelInstall("linux", "/home/intelliai", fs([spec.node, spec.script, timer]))).toMatchObject({ status: "ok", unit });
    expect(checkSentinelInstall("linux", "/home/intelliai", fs([spec.node, timer]))).toMatchObject({ status: "stale", missing: ["/srv/omb/cli.js"] });
    // the service without its timer never runs
    expect(checkSentinelInstall("linux", "/home/intelliai", fs([spec.node, spec.script]))).toMatchObject({ status: "stale", missing: [timer] });
    expect(checkSentinelInstall("darwin", "/Users/intelliai", fs([]))).toEqual({ status: "not_installed", unit: "/Users/intelliai/Library/LaunchAgents/com.intelliai.sentinel.plist" });
    files.set(unit, "garbage");
    expect(checkSentinelInstall("linux", "/home/intelliai", fs([]))).toEqual({ status: "unreadable", unit });
    expect(checkSentinelInstall("win32", "C:\\Users\\intelliai", fs([]))).toEqual({ status: "unsupported" });
  });
});
