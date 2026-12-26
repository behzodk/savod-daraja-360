import { describe, expect, it } from "vitest";
import { checkText, emptyText, isShort } from "./text-values";

const good = { ...emptyText(), title: " Sarlavha ", grade: 2 as const, body: "Bir ikki.\r\nUch." };

describe("own text", () => {
  it("is trimmed, with blank event lines and empty questions dropped", () => {
    const { text } = checkText(
      {
        ...good,
        events: "Birinchi\r\n\r\n Ikkinchi ",
        questions: [
          { ask: "", answer: "", kind: "literal" },
          { ask: " Kim? ", answer: "", kind: "literal" },
        ],
      },
      "id",
    );
    expect(text).toMatchObject({
      title: "Sarlavha",
      body: "Bir ikki.\nUch.",
      events: ["Birinchi", "Ikkinchi"],
      questions: [{ ask: "Kim?", answer: "", kind: "literal" }],
    });
  });

  it("needs a title, a grade and at least one word", () => {
    expect(checkText({ ...emptyText(), body: " — ! " }, "id").errors).toEqual({
      title: "missing",
      grade: "missing",
      body: "missing",
    });
  });

  it("enforces the length limits the stores count", () => {
    expect(checkText({ ...good, body: "a ".repeat(3001) }, "id").errors?.body).toBe("long");
    expect(checkText({ ...good, events: "a".repeat(301) }, "id").errors?.events).toBe("long");
    expect(checkText({ ...good, events: "a\n".repeat(13) }, "id").errors?.events).toBe("many");
    const question = { ask: "Kim?", answer: "a".repeat(301), kind: "literal" as const };
    expect(checkText({ ...good, questions: [question] }, "id").errors?.question).toEqual({
      index: 0,
      why: "long",
    });
    expect(
      checkText({ ...good, questions: Array(11).fill({ ...question, answer: "" }) }, "id").errors
        ?.questions,
    ).toBe("many");
    expect(checkText({ ...good, events: "a".repeat(300) }, "id").text).toBeDefined();
  });

  it("warns about a text too short to judge", () => {
    expect(isShort("bir ikki")).toBe(true);
    expect(isShort("so‘z ".repeat(20))).toBe(false);
  });
});
