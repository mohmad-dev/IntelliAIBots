import { z } from "zod";

import type { RoutineRunOn } from "./routines.ts";

/** Where a routine, webhook or app trigger runs. "maus" is the wire and on-disk name for this computer, which older
 * phones, team files, backups and saved routines hold; "intelliai", which builds from the rename briefly wrote, reads
 * as it. */
export const runOnSchema = z.preprocess((value) => (value === "intelliai" ? "maus" : value), z.enum(["maus", "cloud"]));

export function loadRunOn(value: unknown): RoutineRunOn {
  return value === "cloud" ? "cloud" : "maus";
}
