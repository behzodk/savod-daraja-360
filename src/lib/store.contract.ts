/** The behaviour both stores must share. Run by the test file of each implementation. */
import { beforeEach, describe, expect, it } from "vitest";
import { StoreError, type Store, type StoreErrorCode } from "./store";
import { LIMITS, type Assessment, type Class, type Passage, type Student } from "./types";

const id = () => crypto.randomUUID();

const newClass = (change: Partial<Class> = {}): Omit<Class, "createdAt"> => ({
  id: id(),
  name: "3-A",
  grade: 3,
  targetWcpm: 60,
  archivedAt: null,
  ...change,
});
const newStudent = (classId: string, change: Partial<Student> = {}) => ({
  id: id(),
  classId,
  name: "Anvar",
  position: 1,
  note: "",
  archivedAt: null,
  ...change,
});
const newText = (change: Partial<Passage> = {}): Passage => ({
  id: id(),
  title: "Matn",
  grade: 2,
  body: "Bir ikki uch to‘rt.",
  events: ["a"],
  questions: [{ ask: "?", answer: "!", kind: "literal" }],
  ...change,
});
const newResult = (studentId: string, change: Partial<Assessment> = {}): Assessment => ({
  id: id(),
  studentId,
  passage: newText(),
  seconds: 12.5,
  lastWord: 3,
  marks: [{ word: 1, kind: "misread", said: "ikkita" }],
  retell: null,
  answers: [null],
  targetWcpm: null,
  note: "",
  assessedAt: "2026-10-01T08:00:00.000Z",
  ...change,
});

export function describeStore(name: string, create: () => Store): void {
  describe(`${name}: Store behaviour`, () => {
    let store: Store;
    let room: Class;
    let pupil: Student;

    const rejects = (promise: Promise<unknown>, code: StoreErrorCode) =>
      expect(promise).rejects.toSatisfy((e) => e instanceof StoreError && e.code === code);

    beforeEach(async () => {
      store = create();
      room = await store.saveClass(newClass());
      [pupil] = await store.saveStudents([newStudent(room.id)]);
    });

    it("saves a profile and returns a copy", async () => {
      const profile = { fullName: "O‘qituvchi", school: "", speechConsentAt: null };
      const saved = await store.saveProfile(profile);
      saved.fullName = "changed";
      expect(await store.getProfile()).toEqual(profile);
    });

    it("replaces by id and keeps the creation time", async () => {
      const again = await store.saveClass({ ...room, name: "3-B" });
      expect(again).toEqual({ ...room, name: "3-B" });
      expect((await store.listClasses()).filter((c) => c.id === room.id)).toHaveLength(1);
    });

    it("saves the same result once, however often it is sent", async () => {
      const result = newResult(pupil.id, { retell: [true], answers: [null] });
      await store.saveAssessment(result);
      await store.saveAssessment(result);
      expect(await store.listAssessments(pupil.id)).toEqual([result]);
      expect(await store.getAssessment(result.id)).toEqual(result);
    });

    it("hides archived rows unless asked", async () => {
      const archivedAt = "2026-10-02T00:00:00.000Z";
      await store.saveStudents([{ ...pupil, archivedAt }]);
      expect(await store.listStudents(room.id)).toEqual([]);
      expect(await store.listStudents(room.id, { archived: true })).toHaveLength(1);
      expect((await store.getStudent(pupil.id)).archivedAt).toBe(archivedAt);
      await store.saveClass({ ...room, archivedAt });
      expect((await store.listClasses()).map((c) => c.id)).not.toContain(room.id);
      expect((await store.listClasses({ archived: true })).map((c) => c.id)).toContain(room.id);
    });

    it("orders pupils by number, then name", async () => {
      await store.saveStudents([
        newStudent(room.id, { name: "Zafar", position: 2 }),
        newStudent(room.id, { name: "Bobur", position: 2 }),
      ]);
      const names = (await store.listStudents(room.id)).map((s) => s.name);
      expect(names).toEqual(["Anvar", "Bobur", "Zafar"]);
    });

    it("saves a list of pupils all or nothing", async () => {
      await rejects(
        store.saveStudents([newStudent(room.id), newStudent(room.id, { name: "  " })]),
        "invalid",
      );
      expect(await store.listStudents(room.id)).toHaveLength(1);
    });

    it("lists texts newest first and keeps the snapshot of a deleted one", async () => {
      const first = await store.saveText(newText({ title: "Birinchi" }));
      await new Promise((done) => setTimeout(done, 2));
      const second = await store.saveText(newText({ title: "Ikkinchi" }));
      await store.saveText({ ...first, title: "Birinchi, tuzatilgan" });
      expect((await store.listTexts()).map((t) => t.id).slice(0, 2)).toEqual([second.id, first.id]);
      const result = await store.saveAssessment(newResult(pupil.id, { passage: first }));
      await store.deleteText(first.id);
      expect((await store.getAssessment(result.id)).passage).toEqual(first);
    });

    it("gives the latest result per pupil of the class, and results newest first", async () => {
      const [other] = await store.saveStudents([newStudent(room.id)]);
      const old = newResult(pupil.id);
      const recent = newResult(pupil.id, { assessedAt: "2026-11-01T08:00:00.000Z" });
      const second = newResult(other.id);
      for (const r of [recent, old, second]) await store.saveAssessment(r);
      const latest = await store.listLatestAssessments(room.id);
      expect(latest.map((a) => a.id).sort()).toEqual([recent.id, second.id].sort());
      expect((await store.listAssessments(pupil.id)).map((a) => a.id)).toEqual([recent.id, old.id]);
    });

    it("deletes a pupil with the results, and resolves when already gone", async () => {
      const result = await store.saveAssessment(newResult(pupil.id));
      await store.deleteStudent(pupil.id);
      await store.deleteStudent(pupil.id);
      await rejects(store.getStudent(pupil.id), "not-found");
      await rejects(store.getAssessment(result.id), "not-found");
      expect(await store.listLatestAssessments(room.id)).toEqual([]);
    });

    it("deletes a class with its pupils and results", async () => {
      const result = await store.saveAssessment(newResult(pupil.id));
      await store.deleteClass(room.id);
      await store.deleteClass(room.id);
      await rejects(store.getStudent(pupil.id), "not-found");
      await rejects(store.getAssessment(result.id), "not-found");
      await store.deleteText(id());
      await store.deleteAssessment(id());
    });

    it("calls an unknown id or parent not-found", async () => {
      await rejects(store.getStudent(id()), "not-found");
      await rejects(store.getStudent("nonsense"), "not-found");
      await rejects(store.getAssessment(id()), "not-found");
      await rejects(store.saveStudents([newStudent(id())]), "not-found");
      await rejects(store.saveAssessment(newResult(id())), "not-found");
    });

    it("refuses input beyond the limits", async () => {
      const long = "a".repeat(LIMITS.note + 1);
      await rejects(store.saveClass(newClass({ name: "" })), "invalid");
      await rejects(store.saveClass(newClass({ targetWcpm: 251 })), "invalid");
      await rejects(store.saveStudents([{ ...pupil, note: long }]), "invalid");
      await rejects(store.saveText(newText({ body: "a ".repeat(LIMITS.body) })), "invalid");
      await rejects(store.saveText(newText({ id: "kebab-case" })), "invalid");
      await rejects(store.saveAssessment(newResult(pupil.id, { lastWord: 4 })), "invalid");
      await rejects(store.saveAssessment(newResult(pupil.id, { seconds: NaN })), "invalid");
    });

    it("stops at the number of classes an account may hold, but still replaces", async () => {
      const fill = async () => {
        for (let i = 0; i <= LIMITS.classesPerTeacher; i++) await store.saveClass(newClass());
      };
      await rejects(fill(), "limit");
      expect(await store.listClasses()).toHaveLength(LIMITS.classesPerTeacher);
      await expect(store.saveClass({ ...room, name: "3-V" })).resolves.toBeTruthy();
    });

    it("exports everything, archived rows included", async () => {
      await store.saveStudents([{ ...pupil, archivedAt: "2026-10-02T00:00:00.000Z" }]);
      const result = await store.saveAssessment(newResult(pupil.id));
      const text = await store.saveText(newText());
      const file = await store.exportAll();
      expect(file).toMatchObject({ format: "savod360", version: 1 });
      expect(file.classes.map((c) => c.id)).toContain(room.id);
      expect(file.students.map((s) => s.id)).toContain(pupil.id);
      expect(file.texts.map((t) => t.id)).toContain(text.id);
      expect(file.assessments).toContainEqual(result);
    });

    it("keeps word timings with the result and in the export", async () => {
      const speech = {
        model: "scribe_v2",
        timings: [{ start: 0.1, end: 0.5 }, null],
        repeats: [],
        pauses: [{ beforeWord: 1, seconds: 2.5 }],
        timeByTeacher: true as const,
      };
      const result = await store.saveAssessment(newResult(pupil.id, { speech }));
      expect((await store.getAssessment(result.id)).speech).toEqual(speech);
      expect((await store.exportAll()).assessments).toContainEqual(result);
      const huge = { ...speech, model: "x".repeat(LIMITS.speechBytes) };
      await rejects(store.saveAssessment(newResult(pupil.id, { speech: huge })), "invalid");
      const empty = {} as typeof speech;
      await rejects(store.saveAssessment(newResult(pupil.id, { speech: empty })), "invalid");
    });

    it("keeps nothing of the account after deleting it", async () => {
      await store.deleteAccount();
      await rejects(store.getStudent(pupil.id), "not-found");
      expect((await store.listClasses()).map((c) => c.id)).not.toContain(room.id);
    });
  });
}
