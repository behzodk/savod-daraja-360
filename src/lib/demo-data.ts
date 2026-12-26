import { builtinPassages } from "./content";
import { normalizeWord, speakingSpan, tokenize } from "./score";
import { TEST_PASSAGE, testReading, type TestReadingName } from "./test-reading";
import type { AnswerPoint, Assessment, Class, Mark, Passage, Profile, Student } from "./types";

/**
 * The sample class: invented pupils and raw observations only. What each pupil needs is
 * computed from these by `score()`, like any real result.
 */

const TARGET = 50;
const DAY = 24 * 60 * 60 * 1000;

/** Shown beside every timed reading in the sample class: Uzbek, English. */
export const SAMPLE_RHYTHM_LABEL: [string, string] = [
  "Namuna sinfdagi dastlabki yozuvlar kompyuter ovozidan olingan.",
  "The preloaded sample readings use a computer voice.",
];

interface Session {
  daysAgo: number;
  /** A built-in text; absent for a recorded one. */
  text?: string;
  /** Read by a computer voice: its text, rhythm and time come from the test recording. */
  recording?: TestReadingName;
  seconds?: number;
  /** A word as printed, or [word, what the child said]. */
  misread?: (string | [string, string])[];
  skipped?: string[];
  fixed?: string[];
  /** The child stopped at this word; otherwise the text was finished. */
  stopAt?: string;
  /** One character per event: 1 told, 0 missed. */
  told: string;
  /** One character per question: f full, p partial, n no. */
  answers: string;
}

const PUPILS: { name: string; sessions: Session[] }[] = [
  {
    name: "Aziza",
    sessions: [
      {
        daysAgo: 38,
        text: "akmal",
        seconds: 58,
        misread: ["joyladi"],
        told: "111110",
        answers: "ffp",
      },
      {
        daysAgo: 4,
        text: "temur-lift",
        seconds: 55,
        fixed: ["qavatli"],
        told: "111111",
        answers: "fff",
      },
    ],
  },
  {
    name: "Bekzod",
    sessions: [
      {
        daysAgo: 72,
        text: "akmal",
        seconds: 118,
        misread: [["daftarlarini", "daftarini"], "kechqurun", "tekshirdi", "piyoda", "orqasiga"],
        skipped: ["yana"],
        told: "111100",
        answers: "ffp",
      },
      {
        daysAgo: 51,
        text: "madina-joja",
        seconds: 125,
        misread: [
          ["Kechqurun", "kecha"],
          "tovuqning",
          "to‘nkarib",
          "eshitildi",
          "aylanib",
          "buvisining",
          "chiqa",
        ],
        told: "111100",
        answers: "ffp",
      },
      {
        daysAgo: 33,
        text: "akmal",
        seconds: 104,
        misread: [["daftarlarini", "daftarni"], "Kechqurun", "tekshirdi", "orqasiga", "chiqishdan"],
        skipped: ["esa"],
        fixed: ["bekatga"],
        told: "111110",
        answers: "ffp",
      },
      {
        daysAgo: 16,
        text: "temur-lift",
        seconds: 110,
        misread: [
          ["qavatli", "qavat"],
          "xaltalarni",
          "yuqoriga",
          "charchab",
          "oltinchi",
          "qo‘shnisi",
          "Uchinchi",
        ],
        skipped: ["sekin"],
        told: "111100",
        answers: "ffp",
      },
    ],
  },
  { name: "Dilnoza", sessions: [] },
  {
    name: "Jasur",
    sessions: [
      {
        daysAgo: 16,
        text: "madina-joja",
        seconds: 55,
        misread: ["to‘nkarib"],
        told: "100000",
        answers: "fnn",
      },
    ],
  },
  {
    name: "Madina",
    sessions: [
      {
        daysAgo: 47,
        text: "akmal",
        seconds: 112,
        misread: ["ketayotgan"],
        told: "111100",
        answers: "ffp",
      },
      { daysAgo: 21, text: "temur-lift", seconds: 96, told: "111110", answers: "fff" },
    ],
  },
  {
    name: "Sardor",
    sessions: [
      {
        daysAgo: 9,
        text: "madina-joja",
        seconds: 95,
        misread: [["jo‘jalarga", "jo‘jaga"], "buvisining", "to‘nkarib"],
        skipped: ["sekin"],
        told: "111110",
        answers: "ffp",
      },
    ],
  },
  {
    name: "Nigora",
    sessions: [
      { daysAgo: 36, recording: "hesitant", told: "111101", answers: "ffp" },
      { daysAgo: 10, recording: "repeats", told: "111111", answers: "ffp" },
    ],
  },
  { name: "Otabek", sessions: [] },
  {
    name: "Shahlo",
    sessions: [
      {
        daysAgo: 15,
        text: "lola-mushuk",
        seconds: 75,
        misread: ["hovlida"],
        skipped: ["oppoq"],
        stopAt: "izladi",
        told: "",
        answers: "",
      },
    ],
  },
  {
    name: "Umid",
    sessions: [
      {
        daysAgo: 29,
        text: "lola-mushuk",
        seconds: 90,
        misread: ["mushugi", "hovlida", "izladi", "darrov", "uxlagan"],
        skipped: ["ortida"],
        told: "11010",
        answers: "fpn",
      },
      {
        daysAgo: 6,
        text: "nodir-olma",
        seconds: 82,
        misread: [["yetmadi", "yetdi"], "chaqirdi", "narvon", "baland", "yeyishdi"],
        told: "110110",
        answers: "ffp",
      },
    ],
  },
  {
    name: "Kamola",
    sessions: [
      {
        daysAgo: 12,
        text: "temur-lift",
        seconds: 102,
        misread: ["qavatli"],
        fixed: ["xaltalarni"],
        told: "111011",
        answers: "ffp",
      },
    ],
  },
  {
    name: "Javohir",
    sessions: [
      {
        daysAgo: 18,
        text: "akmal",
        seconds: 52,
        misread: [["qolganini", "qoldi"], "bekatga", "joyladi"],
        skipped: ["yana"],
        told: "111110",
        answers: "ffp",
      },
    ],
  },
  {
    name: "Sevinch",
    sessions: [{ daysAgo: 45, text: "temur-lift", seconds: 51, told: "111111", answers: "ffp" }],
  },
  { name: "Ulug‘bek", sessions: [] },
];

const uuid = (kind: number, n: number) =>
  `00000000-0000-4000-8000-${kind}${String(n).padStart(11, "0")}`;

export const sampleReaderId = uuid(2, PUPILS.findIndex((p) => p.sessions.length === 0) + 1);

function assessment(session: Session, id: string, studentId: string, now: Date): Assessment {
  const speech = session.recording ? testReading(session.recording).speech! : undefined;
  const passage = speech
    ? TEST_PASSAGE
    : (builtinPassages.find((p) => p.id === session.text) as Passage);
  const words = tokenize(passage.body).map((t) => normalizeWord(t.text));
  const index = (word: string) => {
    const i = words.indexOf(normalizeWord(word));
    // A built-in text changed under the sample data: fail loudly rather than mark another word.
    if (i < 0) throw new Error(`"${word}" is not in ${session.text}`);
    return i;
  };
  const marks: Mark[] = [
    ...(session.misread ?? []).map((m): Mark => {
      const [word, said] = typeof m === "string" ? [m] : m;
      return { word: index(word), kind: "misread", ...(said ? { said } : {}) };
    }),
    ...(session.skipped ?? []).map((w): Mark => ({ word: index(w), kind: "skipped" })),
    ...(session.fixed ?? []).map((w): Mark => ({ word: index(w), kind: "self-corrected" })),
  ].sort((a, b) => a.word - b.word);
  const points: Record<string, AnswerPoint> = { f: "full", p: "partial", n: "no" };
  return {
    id,
    studentId,
    passage: structuredClone(passage),
    seconds: speech ? Math.round(speakingSpan(speech.timings)!.seconds) : session.seconds!,
    lastWord: session.stopAt ? index(session.stopAt) : words.length - 1,
    marks,
    retell: session.told ? [...session.told].map((c) => c === "1") : null,
    answers: passage.questions.map((_, i) => points[session.answers[i]] ?? null),
    targetWcpm: TARGET,
    note: "",
    ...(speech ? { speech } : {}),
    assessedAt: new Date(now.getTime() - session.daysAgo * DAY).toISOString(),
  };
}

export function demoData(now: Date): {
  profile: Profile;
  classes: Class[];
  students: Student[];
  texts: Passage[];
  assessments: Assessment[];
} {
  const createdAt = new Date(now.getTime() - 100 * DAY).toISOString();
  const classId = uuid(1, 1);
  const students = PUPILS.map((pupil, i): Student => ({
    id: uuid(2, i + 1),
    classId,
    name: pupil.name,
    position: i + 1,
    note: "",
    archivedAt: null,
    createdAt,
  }));
  let n = 0;
  return {
    profile: { fullName: "Namuna o‘qituvchi", school: "Namuna maktab", speechConsentAt: null },
    classes: [
      {
        id: classId,
        name: "2-B",
        grade: 2,
        targetWcpm: TARGET,
        archivedAt: null,
        createdAt,
      },
    ],
    students,
    texts: [],
    assessments: PUPILS.flatMap((pupil, i) =>
      pupil.sessions.map((s) => assessment(s, uuid(3, ++n), students[i].id, now)),
    ),
  };
}
