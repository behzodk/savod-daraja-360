import { renderToStaticMarkup } from "react-dom/server";
import { expect, it, vi } from "vitest";
import { builtinPassages } from "@/lib/content";
import { QuestionResults } from "./QuestionResults";

vi.mock("@/lib/i18n", () => ({ useT: () => (_uz: string, en: string) => en }));

const passage = builtinPassages[0];

it("shows each question beside its own outcome", () => {
  const html = renderToStaticMarkup(
    <QuestionResults
      passage={passage}
      answers={["full", "no", "no"]}
      outcomes={["first", "hinted", "missed"]}
    />,
  );
  const rows = html.split("</li>");
  ["Correct on first try", "Correct after a hint", "Still incorrect after a hint"].forEach(
    (label, i) => {
      expect(rows[i]).toContain(passage.questions[i].ask);
      expect(rows[i]).toContain(label);
    },
  );
});

it("separates interrupted practice, teacher changes and unanswered questions", () => {
  const html = renderToStaticMarkup(
    <QuestionResults
      passage={passage}
      answers={["no", "full", null]}
      outcomes={["pending", "hinted", null]}
    />,
  );
  expect(html).toContain("Hint shown, no retry yet");
  expect(html).toContain("Correct after a hint");
  expect(html).toContain("Teacher assessment");
  expect(html).toContain("Unanswered");
  expect(html).not.toContain("Still incorrect");
});

it("never infers first tries or retries for older grades", () => {
  const html = renderToStaticMarkup(
    <QuestionResults passage={passage} answers={["full", "no", "partial"]} />,
  );
  expect(html).toContain("Incorrect");
  expect(html).not.toMatch(/hint|first try/i);
});
