import { isValidElement, type ReactNode } from "react";
import { afterEach, expect, it, vi } from "vitest";
import { StoryQuiz } from "./StoryQuiz";
import { render } from "./hooks.harness";
import { builtinPassages } from "@/lib/content";
import { newDraft, reducer, toAssessment } from "@/lib/draft";
import { score } from "@/lib/score";
import type { Spelling } from "@/lib/types";

vi.mock("react", async (real) => ({
  ...(await real<object>()),
  ...(await import("./hooks.harness")).hooks,
}));
afterEach(() => vi.unstubAllGlobals());

function buttons(node: ReactNode): {
  onClick: () => void;
  disabled?: boolean;
  className: string;
  children: ReactNode;
  "data-right"?: boolean;
}[] {
  if (Array.isArray(node)) return node.flatMap(buttons);
  if (!isValidElement<ReturnType<typeof buttons>[number]>(node)) return [];
  return node.type === "button" ? [node.props] : buttons(node.props.children);
}

it.each([true, false])("locks the first miss even when retry success is %s", (success) => {
  vi.stubGlobal("window", { scrollTo: vi.fn() });
  const passage = builtinPassages[0];
  let draft = reducer(newDraft("demo", "test"), { type: "passage", passage, targetWcpm: null });
  const onAttempt = (index: number, right: boolean) => {
    draft = reducer(draft, { type: "quizAttempt", index, right });
  };
  const quiz = () =>
    StoryQuiz({
      passage,
      answers: draft.answers,
      outcomes: draft.quizOutcomes,
      onAttempt,
      onDone: vi.fn(),
      onSpell: vi.fn(),
    });
  let page = render(quiz);
  const choices = () => buttons(page(true)).filter((b) => b["data-right"] !== undefined);
  const choose = (right: boolean) => {
    const option = choices().find(
      (b) => JSON.stringify(b.children).includes('"' + passage.questions[0].answer + '"') === right,
    )!;
    expect(option.disabled).toBe(false);
    option.onClick();
    const go = buttons(page()).find((b) => b.className === "quiz-go")!;
    expect(go.disabled).toBe(false);
    go.onClick();
  };
  choose(false);
  expect(choices().every((b) => !b.disabled && !b["data-right"])).toBe(true);
  expect(JSON.stringify(page())).toContain("Bu ichimlik oppoq.");
  expect(draft.quizOutcomes?.[0]).toBe("pending");
  page = render(quiz);
  expect(JSON.stringify(page())).toContain("Bu ichimlik oppoq.");
  choose(success);
  expect(choices().every((b) => b.disabled)).toBe(true);
  expect(choices().filter((b) => b["data-right"])).toHaveLength(1);
  const saved = toAssessment(draft, "uz");
  expect(saved.passage.quizOutcomes?.[0]).toBe(success ? "hinted" : "missed");
  expect(saved.answers[0]).toBe("no");
  expect(score(saved).comprehension).toBe(0);
  buttons(page())
    .find((b) => b.className === "quiz-go")!
    .onClick();
  expect(choices().every((b) => !b.disabled)).toBe(true);
});

it("keeps the first spelling even when corrected after a hint", () => {
  vi.stubGlobal("window", { scrollTo: vi.fn() });
  let spelling: Spelling | undefined;
  const onSpell = vi.fn((item: Spelling) => {
    spelling = item;
  });
  const page = render(() =>
    StoryQuiz({
      passage: builtinPassages[0],
      answers: ["full", "full", "full"],
      onAttempt: vi.fn(),
      onDone: vi.fn(),
      spelling,
      onSpell,
    }),
  );
  const pick = (letter: string) =>
    buttons(page(true)).find(
      (b) =>
        isValidElement<{ children: string }>(b.children) && b.children.props.children === letter,
    )!;
  pick("o").onClick();
  expect(pick("u").disabled).toBe(false);
  pick("u").onClick();
  expect(pick("u")["data-right"]).toBe(true);
  expect(onSpell).toHaveBeenCalledTimes(1);
  expect(spelling?.written).toBe("moshuk");
});
