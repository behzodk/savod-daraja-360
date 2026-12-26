import { describe, expect, it } from "vitest";
import { parseNames } from "./names";

describe("a pasted name list", () => {
  it("drops blank lines, numbering, tabs and extra spaces, with any line ending", () => {
    const text =
      "\uFEFF1. Ali\r\n\r\n2) Vali   Karimov \r3\tAziza\n   \n4 - Lola\n• Olim\n5.\n10.Sevara";
    expect(parseNames(text).names).toEqual([
      "Ali",
      "Vali Karimov",
      "Aziza",
      "Lola",
      "Olim",
      "Sevara",
    ]);
  });

  it("keeps duplicates and names them once, ignoring case and apostrophe variant", () => {
    const result = parseNames("Ulug‘bek\nAli\nulug'bek\nAli\nAli", []);
    expect(result.names).toHaveLength(5);
    expect(result.duplicates).toEqual(["ulug'bek", "Ali"]);
  });

  it("notices a name already in the register", () => {
    expect(parseNames("Aziza", ["aziza"]).duplicates).toEqual(["Aziza"]);
  });

  it("reports names over the limit without cutting them", () => {
    const long = "A".repeat(121);
    const result = parseNames(`${"B".repeat(120)}\n${long}`);
    expect(result.tooLong).toEqual([long]);
    expect(result.names).toHaveLength(2);
  });
});
