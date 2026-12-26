import { describe, expect, it } from "vitest";
import { sameTyped } from "./typed";

describe("typed confirmation", () => {
  it("matches the name however its apostrophe and case are typed", () => {
    expect(sameTyped(" ulug'bek ", "Ulug‘bek")).toBe(true);
    expect(sameTyped("Ali@Example.uz", "ali@example.uz")).toBe(true);
  });

  it("never matches something else or nothing", () => {
    expect(sameTyped("Ali", "Aliyev")).toBe(false);
    expect(sameTyped("", "")).toBe(false);
  });
});
