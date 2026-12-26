import { isValidElement, type ReactElement, type ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";

import { EditRecord } from "./EditRecord";
import { render } from "@/components/listen/hooks.harness";
import { ObservationEditor } from "@/components/listen/ObservationEditor";
import type { Assessment, Observation } from "@/lib/types";

const mutate = vi.fn();
vi.mock("react", async (real) => ({
  ...(await real<object>()),
  ...(await import("@/components/listen/hooks.harness")).hooks,
}));
vi.mock("@/lib/i18n", () => ({ useT: () => (_uz: string, en: string) => en }));
vi.mock("@/lib/queries", () => ({ useSaveAssessment: () => ({ mutate, isPending: false }) }));

// What the test reads and calls on an element.
type Element = ReactElement<{
  children?: ReactNode;
  value?: Observation;
  onChange: (value: Observation) => void;
  onSeconds: (seconds: number) => void;
  onClick: () => void;
}>;

/** The first element in the tree whose props pass. */
function find(node: ReactNode, test: (e: Element) => boolean): Element | null {
  if (Array.isArray(node)) {
    return node.reduce<Element | null>((found, n) => found ?? find(n, test), null);
  }
  if (!isValidElement<Element["props"]>(node)) return null;
  return test(node) ? node : find(node.props.children, test);
}

const assessment: Assessment = {
  id: "a",
  studentId: "s",
  passage: { id: "t", title: "T", grade: 1, body: "Bir ikki.", events: [], questions: [] },
  seconds: 5,
  lastWord: 1,
  marks: [],
  retell: null,
  answers: [],
  targetWcpm: null,
  note: "",
  assessedAt: "2026-10-01T00:00:00.000Z",
  speech: { model: "scribe_v2", timings: [{ start: 0, end: 1 }, null], repeats: [], pauses: [] },
};

describe("a time edited in a saved result", () => {
  it("is marked as the teacher's and saved", () => {
    const view = render(() => EditRecord({ assessment, name: "Ali", onClose: () => {} }));
    const editor = () => find(view(), (e) => e.type === ObservationEditor)!;
    const inner = ObservationEditor({
      value: editor().props.value as Observation,
      onChange: editor().props.onChange,
    });
    find(inner, (e) => "onSeconds" in e.props)!.props.onSeconds(9);
    find(view(), (e) => e.props.children === "Save")!.props.onClick();
    expect(mutate.mock.calls[0][0]).toMatchObject({
      seconds: 9,
      speech: { ...assessment.speech, timeByTeacher: true },
    });
  });
});
