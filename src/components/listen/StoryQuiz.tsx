import { useEffect, useRef, useState } from "react";
import { ArrowRight, Check, Lightbulb, Star, Undo2 } from "lucide-react";
import { quizFor, shuffle } from "@/lib/quiz";
import { storyFor } from "@/lib/story";
import type { AnswerPoint, Passage, QuizOutcomes, Spelling } from "@/lib/types";

type Props = {
  passage: Passage;
  answers: (AnswerPoint | null)[];
  outcomes?: QuizOutcomes;
  onAttempt: (index: number, right: boolean) => void;
  onDone: () => void;
  spelling?: Spelling;
  onSpell: (value: Spelling) => void;
};

export function StoryQuiz({
  passage,
  answers,
  outcomes,
  onAttempt,
  onDone,
  spelling,
  onSpell,
}: Props) {
  const [questions] = useState(() =>
    quizFor(passage).map((q) => ({ ...q, options: shuffle(q.options) })),
  );
  const unfinished = (_: unknown, i: number) =>
    outcomes?.[i] === "pending" || (!outcomes?.[i] && !answers[i]);
  const [index, setIndex] = useState(() => {
    const missing = questions.findIndex(unfinished);
    return missing < 0 ? questions.length : missing;
  });
  const [choice, setChoice] = useState<number | null>(null);
  const [practice, setPractice] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const story = storyFor(passage);
  const [letters] = useState(() => (story ? shuffle([story.right, story.other]) : []));
  const [skip, setSkip] = useState(Boolean(spelling));
  const [practiceWord, setPracticeWord] = useState<string | null>(null);
  const spellingRetry = spelling && spelling.written !== spelling.expected && practiceWord === null;
  const shownWord = spellingRetry ? undefined : (practiceWord ?? spelling?.written);
  const heading = useRef<HTMLHeadingElement>(null);
  const question = questions[index];
  const outcome = outcomes?.[index];
  const firstCorrect = outcome === "first";
  const tryingAgain = outcome === "pending";
  const answered = !!outcome && !tryingAgain;
  const correct = firstCorrect || outcome === "hinted";
  const total = answers.filter((a) => a === "full").length;
  useEffect(() => {
    heading.current?.focus();
    window.scrollTo(0, 0);
  }, [index, practice, skip]);

  function advance() {
    if (answered) {
      setChoice(null);
      const next = questions.findIndex(unfinished);
      setIndex(next < 0 ? questions.length : next);
    } else if (choice !== null) {
      const right = question.options[choice].correct;
      if (!right && !tryingAgain) setChoice(null);
      onAttempt(index, right);
    }
  }

  return (
    <main className="story-sky quiz-page" lang="uz">
      <div className="quiz-wrap">
        <header className="flex items-center justify-between gap-3 py-5">
          <strong className="font-reading text-lg">{passage.title}</strong>
          {question && (
            <button className="quiz-exit" onClick={() => setLeaving(true)}>
              O‘qituvchiga
            </button>
          )}
        </header>
        {leaving ? (
          <section className="quiz-paper">
            <h1>Savollarni tugatmasdan chiqasizmi?</h1>
            <p>Javobsiz savollar hisobga olinmaydi.</p>
            <button className="quiz-go" onClick={() => setLeaving(false)}>
              Davom etish
            </button>
            <button className="quiz-exit" onClick={onDone}>
              Natijaga o‘tish
            </button>
          </section>
        ) : practice ? (
          <Sequence passage={passage} onDone={() => setPractice(false)} />
        ) : question ? (
          <>
            <div className="quiz-progress">
              <span>
                {index + 1} / {questions.length}
              </span>
              {questions.map((q, i) => (
                <span
                  key={q.ask}
                  className={i === index && !answered ? "here" : answers[i] ? "complete" : ""}
                />
              ))}
              <Star
                key={total}
                className={firstCorrect ? "earned-star" : undefined}
                aria-hidden
                fill="#ffdb49"
                strokeWidth={2.5}
              />
              {total}
            </div>
            <section className="quiz-paper" key={index} data-celebrate={correct}>
              <img
                className="quiz-friend"
                width="360"
                height="180"
                src={correct ? "/cheering-cat.svg" : "/reading-cat.svg"}
                alt=""
              />
              <h1 tabIndex={-1} ref={heading}>
                {question.ask}
              </h1>
              <div
                className="quiz-options"
                data-pictures={question.options.every((o) => o.picture)}
              >
                {question.options.map((o, i) => (
                  <button
                    key={o.text}
                    disabled={answered}
                    aria-pressed={choice === i}
                    data-right={answered && o.correct}
                    data-wrong={answered && choice === i && !o.correct}
                    onClick={() => setChoice(i)}
                  >
                    <span aria-hidden className="quiz-icon">
                      {o.picture ?? String.fromCharCode(65 + i)}
                    </span>
                    <span>{o.text}</span>
                    <Check
                      className="quiz-check"
                      strokeWidth={3}
                      aria-hidden
                      visibility={(answered ? o.correct : choice === i) ? "visible" : "hidden"}
                    />
                  </button>
                ))}
              </div>
              <div role="status" className="quiz-message">
                {tryingAgain && <Hint text={question.hint} />}
                {outcome === "hinted" && (
                  <span className="quiz-reward">Barakalla, bu safar topding!</span>
                )}
                {answered &&
                  outcome !== "hinted" &&
                  (firstCorrect ? (
                    <span className="quiz-reward">
                      {["Barakalla!", "Ajoyib!", "Zo‘r!", "Ofarin!"][index % 4]}
                      <span>
                        <Star aria-hidden size={22} fill="#ffce36" stroke="#955003" />
                        +1 <span className="sr-only">yulduz</span>
                      </span>
                    </span>
                  ) : (
                    "To‘g‘ri javob — " + question.answer
                  ))}
              </div>
              <button className="quiz-go" disabled={choice === null} onClick={advance}>
                {answered
                  ? !questions.some(unfinished)
                    ? story
                      ? "Imlo mashqi"
                      : "Natijam"
                    : "Keyingi savol"
                  : tryingAgain
                    ? "Yana tekshirish"
                    : "Tekshirish"}{" "}
                <ArrowRight aria-hidden />
              </button>
            </section>
          </>
        ) : story && !skip ? (
          <section className="quiz-paper">
            <h1 tabIndex={-1} ref={heading}>
              So‘zni to‘ldir
            </h1>
            <span aria-hidden className="text-6xl">
              {story.picture}
            </span>
            <p className="text-4xl font-bold tracking-wider">{shownWord ?? story.blank}</p>
            <div className="quiz-options grid-cols-2">
              {letters.map((letter) => (
                <button
                  key={letter}
                  className="text-2xl"
                  disabled={!!shownWord}
                  data-right={!!shownWord && letter === story.right}
                  data-wrong={!!shownWord && letter !== story.right && shownWord !== story.expected}
                  onClick={() => {
                    const written = story.blank.replace("_", letter);
                    if (spellingRetry) setPracticeWord(written);
                    else onSpell({ expected: story.expected, written });
                  }}
                >
                  <span className="mx-auto">{letter}</span>
                </button>
              ))}
            </div>
            <div role="status">
              {spellingRetry && <Hint text={story.hint} />}
              {shownWord &&
                (shownWord === story.expected
                  ? "Ajoyib!"
                  : "To‘g‘ri yozilishi — " + story.expected)}
            </div>
            <button className={spelling ? "quiz-go" : "quiz-exit"} onClick={() => setSkip(true)}>
              {spelling ? "Natijam" : "O‘tkazib yuborish"}
            </button>
          </section>
        ) : (
          <section className="quiz-paper">
            <span aria-hidden className="text-7xl">
              🏆
            </span>
            <h1 tabIndex={-1} ref={heading}>
              Hikoya yakunlandi!
            </h1>
            {questions.length > 0 && (
              <>
                <div className="flex justify-center gap-2" aria-hidden>
                  {questions.map((q, i) => (
                    <Star
                      key={q.ask}
                      size={40}
                      fill={answers[i] === "full" ? "#ffdb49" : "#eeeafa"}
                    />
                  ))}
                </div>
                <p>
                  {questions.length} ta savoldan {total} tasiga birinchi urinishda to‘g‘ri javob
                  berding.
                </p>
              </>
            )}
            {passage.events.length >= 3 && (
              <button className="quiz-go" onClick={() => setPractice(true)}>
                Voqealarni terib chiq <ArrowRight aria-hidden />
              </button>
            )}
            <button className="quiz-exit" onClick={onDone}>
              O‘qituvchiga qaytarish
            </button>
          </section>
        )}
      </div>
    </main>
  );
}

function Hint({ text }: { text: string }) {
  return (
    <div className="quiz-hint">
      <Lightbulb aria-hidden fill="#ffda55" />
      <div>
        <strong>Yana urinib ko‘r!</strong> {text}
      </div>
    </div>
  );
}

// Extra practice comes after the scored questions, so it cannot reveal their answers.
function Sequence({ passage, onDone }: { passage: Passage; onDone: () => void }) {
  const [events] = useState(() => {
    const count = Math.min(passage.grade < 3 ? 3 : 4, passage.events.length);
    return Array.from(
      { length: count },
      (_, i) => passage.events[Math.round((i * (passage.events.length - 1)) / (count - 1))],
    );
  });
  const [order] = useState(() => {
    const ids = shuffle(events.map((_, i) => i));
    if (ids.every((id, i) => id === i)) ids.reverse();
    return ids;
  });
  const [picked, setPicked] = useState<number[]>([]);
  const [checked, setChecked] = useState(false);
  const success = checked && picked.every((id, i) => id === i);
  return (
    <section className="quiz-paper">
      <h1>Avval nima bo‘ldi?</h1>
      <p>Voqealarni boshidan oxirigacha tartib bilan tanla.</p>
      <div className="quiz-options">
        {[...picked, ...order.filter((i) => !picked.includes(i))].map((i) => (
          <button
            key={i}
            disabled={picked.includes(i)}
            aria-pressed={picked.includes(i)}
            onClick={() => setPicked([...picked, i])}
          >
            <span className="quiz-icon">{picked.includes(i) ? picked.indexOf(i) + 1 : "?"}</span>
            {events[i]}
          </button>
        ))}
      </div>
      <p role="status">
        {checked && (success ? "Ajoyib! Hammasi o‘z joyida!" : "Yana bir o‘ylab ko‘r.")}
      </p>
      {!success && (
        <div className="flex flex-wrap items-center justify-center gap-3">
          <button
            className="quiz-exit"
            disabled={!picked.length}
            onClick={() => {
              setPicked(picked.slice(0, -1));
              setChecked(false);
            }}
          >
            <Undo2 aria-hidden /> Ortga
          </button>
          <button
            className="quiz-go"
            disabled={picked.length !== events.length}
            onClick={() => setChecked(true)}
          >
            Tekshirish
          </button>
        </div>
      )}
      <button className={success ? "quiz-go" : "quiz-exit"} onClick={onDone}>
        Natijam
      </button>
    </section>
  );
}
