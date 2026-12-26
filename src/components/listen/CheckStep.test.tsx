import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

import { Review } from "./Review";
import { CheckStep } from "./CheckStep";
import { builtinPassages } from "@/lib/content";

vi.mock("@/lib/i18n", () => {
  const t = (_uz: string, en: string) => en;
  return { useT: () => t, useLang: () => ({ lang: "en", setLang: () => undefined }) };
});

const nothing = () => undefined;

describe("CheckStep", () => {
  it("draws a proposal in pencil and does not count it", () => {
    const passage = builtinPassages[0];
    const html = renderToStaticMarkup(
      <CheckStep
        passage={passage}
        seconds={30}
        lastWord={8}
        marks={[{ word: 1, kind: "skipped" }]}
        proposals={[{ word: 3, kind: "skipped" }]}
        onSeconds={nothing}
        onLastWord={nothing}
        onMarks={nothing}
      />,
    );
    expect(html).toContain("1 unchecked. Score pending review.");
    expect(html).not.toContain("words correct");
    expect(html).toContain("suggested: skipped, not confirmed");
  });
});

it("puts full playback before the passage and labels the word replay", () => {
  const html = renderToStaticMarkup(
    <CheckStep
      passage={builtinPassages[0]}
      seconds={30}
      recording={{ url: "blob:test", blob: new Blob(), seconds: 30 }}
      lastWord={8}
      marks={[]}
      onSeconds={nothing}
      onLastWord={nothing}
      onMarks={nothing}
    />,
  );
  expect(html).toContain("Play recording");
  expect(html.indexOf("Replay from start")).toBeGreaterThan(0);
  expect(html.indexOf("Replay from start")).toBeLessThan(html.indexOf("Lolaning"));
  const review = renderToStaticMarkup(
    <Review
      index={1}
      total={1}
      text="Lolaning"
      proposal={{ word: 0, kind: "skipped" }}
      onYes={nothing}
      onNo={nothing}
      onClose={nothing}
      onHear={nothing}
    />,
  );
  expect(review).toContain("Replay this part");
});
