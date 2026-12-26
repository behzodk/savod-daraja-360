import { demoData } from "./demo-data";
import { tokenize } from "./score";
import { StoreError, type Store } from "./store";
import { byPosition } from "./store.supabase";
import { LIMITS, type Assessment, type Class, type Student, type Timestamp } from "./types";

// The demo refuses what the database refuses (see the migration), so the screens behave alike.

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const ASSESSMENTS_PER_TEACHER = 20000;

/** What travels to and from a database: a deep copy without `undefined`. */
const clone = <T>(value: T): T => JSON.parse(JSON.stringify(value)) as T;

function check(ok: boolean, what: string): void {
  if (!ok) throw new StoreError("invalid", what);
}

/** Characters as Postgres counts them. */
const length = (text: string) => [...text].length;
const atMost = (text: string, max: number) => typeof text === "string" && length(text) <= max;
const filled = (text: string, max: number) => atMost(text, max) && !/^ *$/.test(text);
const whole = (n: number, min: number, max: number) => Number.isInteger(n) && n >= min && n <= max;
const list = (value: unknown, max: number, chars: number) =>
  Array.isArray(value) && value.length <= max && JSON.stringify(value).length <= chars;
const target = (n: number | null) => n === null || whole(n, 1, LIMITS.targetWcpm);

function time(value: string): Timestamp {
  const date = new Date(value);
  check(!Number.isNaN(date.getTime()), "bad timestamp");
  return date.toISOString();
}

function room(rows: Map<string, unknown>, ids: string[], max: number): void {
  const added = new Set(ids.filter((id) => !rows.has(id))).size;
  if (added && rows.size + added > max) throw new StoreError("limit", "row limit reached");
}

function find<T>(rows: Map<string, T>, id: string): T {
  const row = rows.get(id);
  if (!row) throw new StoreError("not-found", `no row ${id}`);
  return row;
}

const newest = (a: Assessment, b: Assessment) =>
  b.assessedAt.localeCompare(a.assessedAt) || a.id.localeCompare(b.id);

function load(now: Date) {
  const data = demoData(now);
  const byId = <T extends { id: string }>(rows: T[]) => new Map(rows.map((r) => [r.id, r]));
  return {
    profile: data.profile,
    classes: byId(data.classes),
    students: byId(data.students),
    // Newest first is the order of insertion, reversed.
    texts: byId(data.texts),
    assessments: byId(data.assessments),
  };
}

/** The sample class, held in memory: a reload starts over. */
export function createDemoStore(now: () => Date = () => new Date()): Store {
  let db = load(now());

  const classes = (archived: boolean): Class[] =>
    [...db.classes.values()]
      .filter((c) => archived || !c.archivedAt)
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt) || a.id.localeCompare(b.id));
  const texts = () => [...db.texts.values()].reverse();

  function removeStudent(id: string): void {
    db.students.delete(id);
    for (const a of db.assessments.values()) if (a.studentId === id) db.assessments.delete(a.id);
  }

  return {
    async getProfile() {
      return clone(db.profile);
    },

    async saveProfile(profile) {
      check(atMost(profile.fullName, LIMITS.personName), "name");
      check(atMost(profile.school, LIMITS.school), "school");
      db.profile = clone({
        fullName: profile.fullName,
        school: profile.school,
        speechConsentAt: profile.speechConsentAt && time(profile.speechConsentAt),
      });
      return clone(db.profile);
    },

    async listClasses({ archived = false } = {}) {
      return clone(classes(archived));
    },

    async saveClass(value) {
      check(UUID.test(value.id), "id");
      check(filled(value.name, LIMITS.className), "class name");
      check(whole(value.grade, 1, 4), "grade");
      check(target(value.targetWcpm), "target");
      const row: Class = {
        id: value.id,
        name: value.name,
        grade: value.grade,
        targetWcpm: value.targetWcpm,
        archivedAt: value.archivedAt && time(value.archivedAt),
        createdAt: db.classes.get(value.id)?.createdAt ?? now().toISOString(),
      };
      room(db.classes, [row.id], LIMITS.classesPerTeacher);
      db.classes.set(row.id, row);
      return clone(row);
    },

    async deleteClass(id) {
      db.classes.delete(id);
      for (const s of db.students.values()) if (s.classId === id) removeStudent(s.id);
    },

    async listStudents(classId, { archived = false } = {}) {
      return clone(
        [...db.students.values()]
          .filter((s) => s.classId === classId && (archived || !s.archivedAt))
          .sort(byPosition),
      );
    },

    async getStudent(id) {
      return clone(find(db.students, id));
    },

    async saveStudents(values) {
      // Every row is checked before any is written: all or nothing.
      const rows = values.map((value): Student => {
        check(UUID.test(value.id) && UUID.test(value.classId), "id");
        check(filled(value.name, LIMITS.personName), "pupil name");
        check(whole(value.position, 1, LIMITS.position), "position");
        check(atMost(value.note, LIMITS.note), "note");
        find(db.classes, value.classId);
        return {
          id: value.id,
          classId: value.classId,
          name: value.name,
          position: value.position,
          note: value.note,
          archivedAt: value.archivedAt && time(value.archivedAt),
          createdAt: db.students.get(value.id)?.createdAt ?? now().toISOString(),
        };
      });
      room(
        db.students,
        rows.map((r) => r.id),
        LIMITS.studentsPerTeacher,
      );
      for (const row of rows) db.students.set(row.id, row);
      return clone(rows);
    },

    async deleteStudent(id) {
      removeStudent(id);
    },

    async listTexts() {
      return clone(texts());
    },

    async saveText(value) {
      check(UUID.test(value.id), "id");
      check(filled(value.title, LIMITS.title), "title");
      check(whole(value.grade, 1, 4), "grade");
      check(filled(value.body, LIMITS.body), "body");
      check(list(value.events, LIMITS.events, 8000), "events");
      check(list(value.questions, LIMITS.questions, 16000), "questions");
      const { id, title, grade, body, events, questions } = value;
      const row = clone({ id, title, grade, body, events, questions });
      room(db.texts, [id], LIMITS.textsPerTeacher);
      db.texts.set(id, row);
      return clone(row);
    },

    async deleteText(id) {
      db.texts.delete(id);
    },

    async listLatestAssessments(classId) {
      const latest = new Map<string, Assessment>();
      for (const a of [...db.assessments.values()].sort(newest)) {
        if (db.students.get(a.studentId)?.classId !== classId) continue;
        if (!latest.has(a.studentId)) latest.set(a.studentId, a);
      }
      return clone([...latest.values()].sort((a, b) => a.studentId.localeCompare(b.studentId)));
    },

    async listAssessments(studentId) {
      return clone(
        [...db.assessments.values()].filter((a) => a.studentId === studentId).sort(newest),
      );
    },

    async getAssessment(id) {
      return clone(find(db.assessments, id));
    },

    async saveAssessment(value) {
      check(UUID.test(value.id) && UUID.test(value.studentId), "id");
      check(typeof value.passage?.body === "string", "passage");
      check(JSON.stringify(value.passage).length <= 40000, "passage too long");
      const words = tokenize(value.passage.body).length;
      check(whole(words, 1, 3000), "word count");
      check(value.seconds >= 0 && value.seconds <= LIMITS.seconds, "seconds");
      check(value.lastWord === null || whole(value.lastWord, 0, words - 1), "last word");
      check(list(value.marks, LIMITS.marks, 200000), "marks");
      check(value.retell === null || value.retell.length <= LIMITS.events, "retell");
      check(
        value.answers.length <= LIMITS.questions &&
          value.answers.every((a) => a == null || ["full", "partial", "no"].includes(a)),
        "answers",
      );
      check(target(value.targetWcpm), "target");
      check(atMost(value.note, LIMITS.note), "note");
      const { speech } = value;
      check(
        speech === undefined ||
          (typeof speech === "object" &&
            [speech.timings, speech.repeats, speech.pauses].every(Array.isArray) &&
            new TextEncoder().encode(JSON.stringify(speech)).length <= LIMITS.speechBytes),
        "speech",
      );
      find(db.students, value.studentId);
      const row = clone<Assessment>({
        id: value.id,
        studentId: value.studentId,
        passage: value.passage,
        seconds: value.seconds,
        lastWord: value.lastWord,
        marks: value.marks,
        retell: value.retell,
        answers: value.answers,
        targetWcpm: value.targetWcpm,
        note: value.note,
        assessedAt: time(value.assessedAt),
        speech,
      });
      room(db.assessments, [row.id], ASSESSMENTS_PER_TEACHER);
      db.assessments.set(row.id, row);
      return clone(row);
    },

    async deleteAssessment(id) {
      db.assessments.delete(id);
    },

    async exportAll() {
      return clone({
        format: "savod360" as const,
        version: 1 as const,
        exportedAt: now().toISOString(),
        profile: db.profile,
        classes: classes(true),
        students: [...db.students.values()].sort(byPosition),
        texts: texts(),
        assessments: [...db.assessments.values()].sort(newest),
      });
    },

    async deleteAccount() {
      db = load(now());
    },
  };
}
