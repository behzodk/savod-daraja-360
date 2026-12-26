import { CheckStep } from "./CheckStep";
import { UnderstandStep } from "./UnderstandStep";
import type { Observation } from "@/lib/types";

/** The check and understand steps of a saved result, without a recording. Controlled. */
export function ObservationEditor({
  value,
  onChange,
}: {
  value: Observation;
  onChange: (value: Observation) => void;
}) {
  return (
    <div className="flex flex-col gap-8">
      <div className="-mx-4 sm:-mx-6">
        <CheckStep
          heading="h2"
          passage={value.passage}
          seconds={value.seconds}
          speech={value.speech}
          // In a saved result null means that not one word was read.
          lastWord={value.lastWord ?? -1}
          marks={value.marks}
          onSeconds={(seconds) =>
            onChange({
              ...value,
              seconds,
              ...(value.speech && { speech: { ...value.speech, timeByTeacher: true } }),
            })
          }
          onLastWord={(word) => onChange({ ...value, lastWord: word < 0 ? null : word })}
          onMarks={(marks) => onChange({ ...value, marks })}
        />
      </div>
      <UnderstandStep
        heading="h2"
        passage={value.passage}
        retell={value.retell}
        answers={value.answers}
        onRetell={(retell) => onChange({ ...value, retell })}
        onAnswers={(answers) => onChange({ ...value, answers })}
      />
    </div>
  );
}
