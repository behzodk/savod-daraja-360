import type { SupabaseClient } from "@supabase/supabase-js";
import { tokenize } from "./score";
import { StoreError, type Store, type StoreErrorCode } from "./store";
import type { Assessment, Class, Passage, Profile, Student, Timestamp } from "./types";

/** Any client, whatever schema it was typed with: the rows are typed here. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type StoreClient = SupabaseClient<any, any, any>;

// ---------------------------------------------------------------- errors

const PAGE = 1000;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const CODES: Record<string, StoreErrorCode> = {
  PGRST301: "unauthenticated",
  PGRST303: "unauthenticated",
  "28000": "unauthenticated",
  "23503": "not-found",
  "42501": "not-found",
  "23514": "invalid",
  "22P02": "invalid",
  "22003": "invalid",
  "22001": "invalid",
  "23502": "invalid",
  SV001: "limit",
};

/** Turns a PostgREST error, an auth error or a thrown value into the only error a Store has. */
export function toStoreError(error: unknown, status?: number): StoreError {
  if (error instanceof StoreError) return error;
  const e = (error ?? {}) as { code?: unknown; message?: unknown; status?: unknown };
  const message = typeof e.message === "string" ? e.message : String(error);
  const code = typeof e.code === "string" ? e.code : "";
  const http = status ?? (typeof e.status === "number" ? e.status : undefined);
  const offline = typeof navigator !== "undefined" && navigator.onLine === false;
  // A request that got no answer has status 0, even when a weak connection still counts as online.
  const result: StoreErrorCode =
    http === 0 || (offline && !http)
      ? "offline"
      : // Before the code: without a session PostgREST answers 401 with 42501.
        http === 401
        ? "unauthenticated"
        : (CODES[code] ?? "unknown");
  return new StoreError(result, message, { cause: error });
}

interface Response<T> {
  data: T | null;
  error: unknown;
  status?: number;
}

async function run<T>(request: () => PromiseLike<Response<T>>): Promise<T | null> {
  let response: Response<T>;
  try {
    response = await request();
  } catch (error) {
    throw toStoreError(error);
  }
  if (response.error) throw toStoreError(response.error, response.status);
  return response.data;
}

async function one<T>(request: () => PromiseLike<Response<T>>): Promise<T> {
  const data = await run(request);
  if (data === null) throw new StoreError("not-found");
  return data;
}

/** Reads every block: the server returns at most 1000 rows at a time. */
async function all<T>(
  block: (from: number, to: number) => PromiseLike<Response<T[]>>,
): Promise<T[]> {
  const rows: T[] = [];
  for (;;) {
    const page = await run(() => block(rows.length, rows.length + PAGE - 1));
    if (!page) throw new StoreError("unknown", "a list came back without rows");
    rows.push(...page);
    if (page.length < PAGE) return rows;
  }
}

/** A row id that is not a uuid cannot exist, and the database would call it invalid input. */
function requireUuid(id: string): void {
  if (!UUID.test(id)) throw new StoreError("not-found", `not a row id: ${id}`);
}

// ---------------------------------------------------------------- rows

const time = (value: string): Timestamp => new Date(value).toISOString();
const timeOrNull = (value: string | null): Timestamp | null =>
  value === null ? null : time(value);

interface ProfileRow {
  full_name: string;
  school: string;
  speech_consent_at: string | null;
}
interface ClassRow {
  id: string;
  name: string;
  grade: Class["grade"];
  target_wcpm: number | null;
  archived_at: string | null;
  created_at: string;
}
interface StudentRow {
  id: string;
  class_id: string;
  name: string;
  position: number;
  note: string;
  archived_at: string | null;
  created_at: string;
}
type TextRow = Passage;
interface AssessmentRow {
  id: string;
  student_id: string;
  passage: Passage;
  seconds: number;
  last_word: number | null;
  marks: Assessment["marks"];
  retell: boolean[] | null;
  answers: Assessment["answers"];
  target_wcpm: number | null;
  note: string;
  assessed_at: string;
  speech?: Assessment["speech"] | null;
}

export const toProfile = (r: ProfileRow): Profile => ({
  fullName: r.full_name,
  school: r.school,
  speechConsentAt: timeOrNull(r.speech_consent_at),
});

export const toClass = (r: ClassRow): Class => ({
  id: r.id,
  name: r.name,
  grade: r.grade,
  targetWcpm: r.target_wcpm,
  archivedAt: timeOrNull(r.archived_at),
  createdAt: time(r.created_at),
});

export const toStudent = (r: StudentRow): Student => ({
  id: r.id,
  classId: r.class_id,
  name: r.name,
  position: r.position,
  note: r.note,
  archivedAt: timeOrNull(r.archived_at),
  createdAt: time(r.created_at),
});

export const toPassage = (r: TextRow): Passage => ({
  id: r.id,
  title: r.title,
  grade: r.grade,
  body: r.body,
  events: r.events,
  questions: r.questions,
});

export const toAssessment = (r: AssessmentRow): Assessment => ({
  id: r.id,
  studentId: r.student_id,
  passage: r.passage,
  seconds: r.seconds,
  lastWord: r.last_word,
  marks: r.marks,
  retell: r.retell,
  answers: r.answers,
  targetWcpm: r.target_wcpm,
  note: r.note,
  assessedAt: time(r.assessed_at),
  ...(r.speech && { speech: r.speech }),
});

const classRow = (v: Omit<Class, "createdAt">) => ({
  id: v.id,
  name: v.name,
  grade: v.grade,
  target_wcpm: v.targetWcpm,
  archived_at: v.archivedAt,
});

const studentRow = (v: Omit<Student, "createdAt">) => ({
  id: v.id,
  class_id: v.classId,
  name: v.name,
  position: v.position,
  note: v.note,
  archived_at: v.archivedAt,
});

const assessmentRow = (v: Assessment) => ({
  id: v.id,
  student_id: v.studentId,
  passage: v.passage,
  word_count: tokenize(v.passage.body).length,
  seconds: v.seconds,
  last_word: v.lastWord,
  marks: v.marks,
  retell: v.retell,
  answers: v.answers,
  target_wcpm: v.targetWcpm,
  note: v.note,
  assessed_at: v.assessedAt,
  // Left out when absent, so results without a recording need no new column.
  ...(v.speech && { speech: v.speech }),
});

/** The register order, applied here so both stores sort names the same way. */
export const byPosition = (a: Student, b: Student): number =>
  a.position - b.position || a.name.localeCompare(b.name, "uz") || a.id.localeCompare(b.id);

// ---------------------------------------------------------------- store

export function createSupabaseStore(client: StoreClient): Store {
  const table = (name: string) => client.from(name);

  async function remove(name: string, id: string): Promise<void> {
    if (!UUID.test(id)) return;
    await run(() => table(name).delete().eq("id", id));
  }

  async function ownerId(): Promise<string> {
    let result;
    try {
      result = await client.auth.getSession();
    } catch (error) {
      throw toStoreError(error);
    }
    if (result.error) throw toStoreError(result.error);
    const id = result.data.session?.user.id;
    if (!id) throw new StoreError("unauthenticated", "no session");
    return id;
  }

  return {
    async getProfile() {
      const row = await run<ProfileRow>(() => table("profiles").select("*").maybeSingle());
      return row ? toProfile(row) : { fullName: "", school: "", speechConsentAt: null };
    },

    async saveProfile(profile) {
      const row = {
        owner_id: await ownerId(),
        full_name: profile.fullName,
        school: profile.school,
        speech_consent_at: profile.speechConsentAt,
      };
      return toProfile(
        await one<ProfileRow>(() =>
          table("profiles").upsert(row, { onConflict: "owner_id" }).select().single(),
        ),
      );
    },

    async listClasses({ archived = false } = {}) {
      const rows = await all<ClassRow>((from, to) => {
        let query = table("classes").select("*");
        if (!archived) query = query.is("archived_at", null);
        return query.order("created_at").order("id").range(from, to);
      });
      return rows.map(toClass);
    },

    async saveClass(value) {
      return toClass(
        await one<ClassRow>(() =>
          table("classes").upsert(classRow(value), { onConflict: "id" }).select().single(),
        ),
      );
    },

    deleteClass: (id) => remove("classes", id),

    async listStudents(classId, { archived = false } = {}) {
      if (!UUID.test(classId)) return [];
      const rows = await all<StudentRow>((from, to) => {
        let query = table("students").select("*").eq("class_id", classId);
        if (!archived) query = query.is("archived_at", null);
        return query.order("position").order("name").order("id").range(from, to);
      });
      return rows.map(toStudent).sort(byPosition);
    },

    async getStudent(id) {
      requireUuid(id);
      return toStudent(
        await one<StudentRow>(() => table("students").select("*").eq("id", id).maybeSingle()),
      );
    },

    async saveStudents(values) {
      if (values.length === 0) return [];
      const rows = await one<StudentRow[]>(() =>
        table("students").upsert(values.map(studentRow), { onConflict: "id" }).select(),
      );
      const saved = new Map(rows.map((row) => [row.id, toStudent(row)]));
      return values.map((value) => {
        const student = saved.get(value.id.toLowerCase());
        if (!student) throw new StoreError("unknown", "a saved pupil was not returned");
        return student;
      });
    },

    deleteStudent: (id) => remove("students", id),

    async listTexts() {
      const rows = await all<TextRow>((from, to) =>
        table("texts")
          .select("*")
          .order("created_at", { ascending: false })
          .order("id")
          .range(from, to),
      );
      return rows.map(toPassage);
    },

    async saveText(value) {
      const row = toPassage(value);
      return toPassage(
        await one<TextRow>(() =>
          table("texts").upsert(row, { onConflict: "id" }).select().single(),
        ),
      );
    },

    deleteText: (id) => remove("texts", id),

    async listLatestAssessments(classId) {
      if (!UUID.test(classId)) return [];
      const rows = await all<AssessmentRow>((from, to) =>
        table("latest_assessments")
          .select("*")
          .eq("class_id", classId)
          .order("student_id")
          .order("id")
          .range(from, to),
      );
      return rows.map(toAssessment);
    },

    async listAssessments(studentId) {
      if (!UUID.test(studentId)) return [];
      const rows = await all<AssessmentRow>((from, to) =>
        table("assessments")
          .select("*")
          .eq("student_id", studentId)
          .order("assessed_at", { ascending: false })
          .order("id")
          .range(from, to),
      );
      return rows.map(toAssessment);
    },

    async getAssessment(id) {
      requireUuid(id);
      return toAssessment(
        await one<AssessmentRow>(() => table("assessments").select("*").eq("id", id).maybeSingle()),
      );
    },

    async saveAssessment(value) {
      const row = assessmentRow(value);
      return toAssessment(
        await one<AssessmentRow>(() =>
          table("assessments").upsert(row, { onConflict: "id" }).select().single(),
        ),
      );
    },

    deleteAssessment: (id) => remove("assessments", id),

    async exportAll() {
      const everything = <T>(name: string) =>
        all<T>((from, to) => table(name).select("*").order("id").range(from, to));
      const [profile, classes, students, texts, assessments] = await Promise.all([
        this.getProfile(),
        this.listClasses({ archived: true }),
        everything<StudentRow>("students"),
        this.listTexts(),
        everything<AssessmentRow>("assessments"),
      ]);
      return {
        format: "savod360",
        version: 1,
        exportedAt: new Date().toISOString(),
        profile,
        classes,
        students: students.map(toStudent).sort(byPosition),
        texts,
        assessments: assessments
          .map(toAssessment)
          .sort((a, b) => b.assessedAt.localeCompare(a.assessedAt) || a.id.localeCompare(b.id)),
      };
    },

    async deleteAccount() {
      await run(() => client.rpc("delete_my_account"));
    },
  };
}
