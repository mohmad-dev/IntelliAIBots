import { z } from "zod";

import type { RoutineRunOn } from "./routines.ts";

/** Where a routine, webhook or app trigger runs. Team files, backups, saved data and older phones from before the
 * rename say "maus" for "intelliai", and still read as it. */
export const runOnSchema = z.preprocess((value) => (value === "maus" ? "intelliai" : value), z.enum(["intelliai", "cloud"]));

export function loadRunOn(value: unknown): RoutineRunOn {
  return value === "cloud" ? "cloud" : "intelliai";
}
