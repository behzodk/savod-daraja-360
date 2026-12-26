/** The shapes of the live row: pure, so they can be tested. */

/** Below this the room is quiet. */
export const SILENT = 0.06;
/** This much unbroken quiet is worth saying. */
const QUIET_STROKES = 20;
/** More than any phone or desktop row can show. */
export const SHOWN = 160;
/** Path units: one pitch is 5 wide, the row 24 high. */
const BASE = 22;

/** 4 to 20 units high, from a level of 0 to 0.5 and up. */
const heightOf = (level: number) => Math.round(4 + 16 * Math.min(1, level / 0.5));

export function strokePath(levels: number[]): string {
  return levels
    .map((level, i) => {
      const x = i * 5 + 1;
      if (level < SILENT) return `M${x + 1} ${BASE - 1}h.01`;
      const height = heightOf(level);
      return `M${x} ${BASE}l${(height * 0.268).toFixed(1)} ${-height}`;
    })
    .join("");
}

export const isQuiet = (levels: number[]) =>
  levels.length >= QUIET_STROKES && levels.slice(-QUIET_STROKES).every((level) => level < SILENT);
