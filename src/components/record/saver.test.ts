import { describe, expect, it, vi } from "vitest";

import { createSaver } from "./saver";

describe("createSaver", () => {
  it("shares a save on its way and is clean once it succeeds", async () => {
    const send = vi.fn(async () => {});
    const saver = createSaver("");
    const both = [saver.save("a", send), saver.save("a", send)];
    expect(await Promise.all(both)).toEqual([true, true]);
    expect(send).toHaveBeenCalledTimes(1);
    expect(saver.dirty("a")).toBe(false);
  });

  it("stays dirty after a failed save and tries again", async () => {
    const send = vi.fn().mockRejectedValueOnce(new Error()).mockResolvedValue(undefined);
    const saver = createSaver("");
    expect(await saver.save("a", send)).toBe(false);
    expect(saver.dirty("a")).toBe(true);
    expect(await saver.save("a", send)).toBe(true);
  });
});
