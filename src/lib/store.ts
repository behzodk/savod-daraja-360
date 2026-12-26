import type { Assessment, Class, ExportFile, Passage, Profile, Student } from "./types";

export type StoreErrorCode =
  /** The request never reached the server; safe to retry, every write is idempotent. */
  | "offline"
  /** No session, or it expired. The UI sends the teacher to /login and keeps the draft. */
  | "unauthenticated"
  /** The row does not exist or belongs to someone else; the two are indistinguishable. */
  | "not-found"
  /** The input breaks a length or range limit from `LIMITS`. */
  | "invalid"
  /** The account holds the maximum number of rows of this kind. */
  | "limit"
  | "unknown";

/** The only error a Store method rejects with. `message` is for logs, never for the screen. */
export class StoreError extends Error {
  override readonly name = "StoreError";
  constructor(
    readonly code: StoreErrorCode,
    message: string = code,
    options?: ErrorOptions,
  ) {
    super(message, options);
  }
}

/**
 * Everything the product screens read and write. Implemented by `createSupabaseStore`
 * (space "app") and `createDemoStore` (space "demo").
 *
 * - `save*` inserts or replaces by `id`, so repeating a call is harmless. Ids are uuids
 *   made with `crypto.randomUUID()` by the caller.
 * - Lists exclude archived rows unless asked, and are complete (implementations page
 *   through server row limits).
 * - `delete*` is permanent and resolves even when the row is already gone.
 */
export interface Store {
  /** Resolves to empty strings and null consent when the teacher has not saved a profile. */
  getProfile(): Promise<Profile>;
  saveProfile(profile: Profile): Promise<Profile>;

  /** Oldest first. */
  listClasses(options?: { archived?: boolean }): Promise<Class[]>;
  /** Also archives and restores, through `archivedAt`. */
  saveClass(value: Omit<Class, "createdAt">): Promise<Class>;
  /** Deletes the class, its pupils and all their results. */
  deleteClass(id: string): Promise<void>;

  /** Ordered by position, then name. */
  listStudents(classId: string, options?: { archived?: boolean }): Promise<Student[]>;
  getStudent(id: string): Promise<Student>;
  /** All or nothing: a rejected row rejects the whole list. Also archives and restores. */
  saveStudents(values: Omit<Student, "createdAt">[]): Promise<Student[]>;
  /** Deletes the pupil and all their results. */
  deleteStudent(id: string): Promise<void>;

  /** The teacher's own texts, newest first. Built-in texts come from content.ts. */
  listTexts(): Promise<Passage[]>;
  saveText(value: Passage): Promise<Passage>;
  /** Saved results keep their snapshot of the text. */
  deleteText(id: string): Promise<void>;

  /** The latest result of each pupil in the class who has one. */
  listLatestAssessments(classId: string): Promise<Assessment[]>;
  /** Every result of one pupil, newest first. */
  listAssessments(studentId: string): Promise<Assessment[]>;
  getAssessment(id: string): Promise<Assessment>;
  saveAssessment(value: Assessment): Promise<Assessment>;
  deleteAssessment(id: string): Promise<void>;

  /** Everything the account holds, archived rows included. */
  exportAll(): Promise<ExportFile>;
  /** Deletes the account and every row it owns. In the demo: resets the sample class. */
  deleteAccount(): Promise<void>;
}
