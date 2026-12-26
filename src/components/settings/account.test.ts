import { describe, expect, it, vi } from "vitest";
import { clearDrafts, deleteThenLeave, markSignOut, signedOutOnPurpose } from "./account";

function memory(entries: Record<string, string> = {}): Storage {
  const map = new Map(Object.entries(entries));
  return {
    get length() {
      return map.size;
    },
    key: (i) => [...map.keys()][i] ?? null,
    getItem: (k) => map.get(k) ?? null,
    setItem: (k, v) => void map.set(k, v),
    removeItem: (k) => void map.delete(k),
    clear: () => map.clear(),
  };
}

function steps(log: string[]) {
  return {
    mark: () => log.push("mark"),
    signOut: async () => log.push("signOut"),
    clearDrafts: () => log.push("drafts"),
    clearCache: () => log.push("cache"),
    load: (url: string) => log.push(`load ${url}`),
  };
}

describe("leaving the account", () => {
  it("removes every draft and nothing else", () => {
    const storage = memory({ "savod:draft:1:u:a": "x", "savod:draft:1:u:b": "y", lang: "en" });
    clearDrafts(storage);
    expect(storage.length).toBe(1);
    expect(storage.getItem("lang")).toBe("en");
  });

  it("deletes first, then signs out, forgets and loads the home page", async () => {
    const log: string[] = [];
    await deleteThenLeave(async () => log.push("delete"), steps(log));
    expect(log).toEqual(["delete", "mark", "signOut", "drafts", "cache", "load /"]);
  });

  it("keeps everything when the deletion fails", async () => {
    const log: string[] = [];
    const fail = vi.fn().mockRejectedValue(new Error("offline"));
    await expect(deleteThenLeave(fail, steps(log))).rejects.toThrow("offline");
    expect(log).toEqual([]);
  });

  it("still forgets when sign-out fails", async () => {
    const log: string[] = [];
    await deleteThenLeave(async () => {}, {
      ...steps(log),
      signOut: () => Promise.reject(new Error("gone")),
    });
    expect(log).toEqual(["mark", "drafts", "cache", "load /"]);
  });

  it("tells a deliberate sign-out from an expired session", () => {
    const storage = memory();
    expect(signedOutOnPurpose(storage, 1_000_000)).toBe(false);
    markSignOut(storage, 1_000_000);
    expect(signedOutOnPurpose(storage, 1_001_000)).toBe(true);
    expect(signedOutOnPurpose(storage, 1_100_000)).toBe(false);
  });
});
