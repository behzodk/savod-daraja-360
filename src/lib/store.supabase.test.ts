import { afterEach, describe, expect, it, vi } from "vitest";
import { StoreError } from "./store";
import { createSupabaseStore, toStoreError, type StoreClient } from "./store.supabase";

interface Query {
  table: string;
  calls: [string, ...unknown[]][];
}
type Answer = { data?: unknown; error?: unknown; status?: number };

/** Records what the store asks for; `answer` plays the server. */
function fake(answer: (query: Query) => Answer, user: string | null = "teacher") {
  const queries: Query[] = [];
  const builder = (table: string) => {
    const query: Query = { table, calls: [] };
    queries.push(query);
    const chain: unknown = new Proxy(
      {},
      {
        get(_, method: string) {
          if (method === "then") {
            return (done: (a: Answer) => unknown, failed: (e: unknown) => unknown) =>
              new Promise<Answer>((resolve) =>
                resolve({ data: null, error: null, status: 200, ...answer(query) }),
              ).then(done, failed);
          }
          return (...args: unknown[]) => {
            query.calls.push([method, ...args]);
            return chain;
          };
        },
      },
    );
    return chain;
  };
  const client = {
    from: builder,
    rpc: (name: string) => builder(`rpc:${name}`),
    auth: {
      getSession: async () => ({
        data: { session: user ? { user: { id: user } } : null },
        error: null,
      }),
    },
  } as unknown as StoreClient;
  return { store: createSupabaseStore(client), queries };
}

const call = (query: Query, method: string) => query.calls.find((c) => c[0] === method)?.slice(1);
const uuid = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
const stamp = "2026-10-01T08:00:00.123456+00:00";
const iso = "2026-10-01T08:00:00.123Z";

const passage = {
  id: "akmal",
  title: "T",
  grade: 2 as const,
  body: "Bir ikki uch.",
  events: [],
  questions: [],
};
const assessmentRow = {
  id: uuid(1),
  owner_id: "teacher",
  student_id: uuid(2),
  passage,
  word_count: 3,
  seconds: 4.5,
  last_word: null,
  marks: [],
  retell: null,
  answers: [null, "full"],
  target_wcpm: null,
  note: "n",
  assessed_at: stamp,
  created_at: stamp,
  updated_at: stamp,
};
const assessment = {
  id: uuid(1),
  studentId: uuid(2),
  passage,
  seconds: 4.5,
  lastWord: null,
  marks: [],
  retell: null,
  answers: [null, "full" as const],
  targetWcpm: null,
  note: "n",
  assessedAt: iso,
};
const studentRow = (n: number, position = n) => ({
  id: uuid(n),
  owner_id: "teacher",
  class_id: uuid(9),
  name: `P${n}`,
  position,
  note: "",
  archived_at: null,
  created_at: stamp,
  updated_at: stamp,
});

afterEach(() => vi.unstubAllGlobals());

describe("row mapping", () => {
  it("reads an assessment without the owner or the word count", async () => {
    const { store } = fake(() => ({ data: assessmentRow }));
    expect(await store.getAssessment(uuid(1))).toEqual(assessment);
  });

  it("writes snake_case with the word count and no server columns", async () => {
    const { store, queries } = fake(() => ({ data: assessmentRow }));
    await store.saveAssessment(assessment);
    const [row, options] = call(queries[0], "upsert")!;
    const { owner_id, created_at, updated_at, ...sent } = assessmentRow;
    expect(row).toEqual({ ...sent, assessed_at: iso });
    expect(options).toEqual({ onConflict: "id" });
  });

  it("maps a class", async () => {
    const row = {
      id: uuid(9),
      name: "2-B",
      grade: 2,
      target_wcpm: 50,
      archived_at: stamp,
      created_at: stamp,
    };
    const { store, queries } = fake(() => ({ data: row }));
    const saved = await store.saveClass({
      id: uuid(9),
      name: "2-B",
      grade: 2,
      targetWcpm: 50,
      archivedAt: iso,
    });
    expect(saved).toMatchObject({ targetWcpm: 50, archivedAt: iso, createdAt: iso });
    const { created_at, ...sent } = row;
    expect(call(queries[0], "upsert")![0]).toEqual({ ...sent, archived_at: iso });
  });

  it("returns saved pupils in the order given and sends nothing for none", async () => {
    const { store, queries } = fake(() => ({ data: [studentRow(2), studentRow(1)] }));
    expect(await store.saveStudents([])).toEqual([]);
    expect(queries).toHaveLength(0);
    const saved = await store.saveStudents(
      [1, 2].map((n) => ({
        id: uuid(n),
        classId: uuid(9),
        name: `P${n}`,
        position: n,
        note: "",
        archivedAt: null,
      })),
    );
    expect(saved.map((s) => s.id)).toEqual([uuid(1), uuid(2)]);
    expect((call(queries[0], "upsert")![0] as object[])[0]).not.toHaveProperty("created_at");
  });

  it("gives the empty profile when there is no row", async () => {
    const { store } = fake(() => ({ data: null }));
    expect(await store.getProfile()).toEqual({ fullName: "", school: "", speechConsentAt: null });
  });

  it("sends the owner with the profile, the conflict key", async () => {
    const profile = { fullName: "A", school: "B", speechConsentAt: iso };
    const { store, queries } = fake(() => ({
      data: { full_name: "A", school: "B", speech_consent_at: stamp },
    }));
    expect(await store.saveProfile(profile)).toEqual(profile);
    expect(call(queries[0], "upsert")).toEqual([
      { owner_id: "teacher", full_name: "A", school: "B", speech_consent_at: iso },
      { onConflict: "owner_id" },
    ]);
  });

  it("does not write a profile without a session", async () => {
    const { store, queries } = fake(() => ({}), null);
    await expect(
      store.saveProfile({ fullName: "", school: "", speechConsentAt: null }),
    ).rejects.toMatchObject({ code: "unauthenticated" });
    expect(queries).toHaveLength(0);
  });
});

describe("queries", () => {
  it("pages past 1000 rows until a short block", async () => {
    const rows = Array.from({ length: 2500 }, (_, i) => studentRow(i + 1));
    const { store, queries } = fake((query) => {
      const [from, to] = call(query, "range") as [number, number];
      return { data: rows.slice(from, to + 1) };
    });
    expect(await store.listStudents(uuid(9))).toHaveLength(2500);
    expect(queries.map((q) => call(q, "range"))).toEqual([
      [0, 999],
      [1000, 1999],
      [2000, 2999],
    ]);
    expect(queries[0].calls.filter((c) => c[0] === "order").at(-1)).toEqual(["order", "id"]);
    expect(call(queries[0], "is")).toEqual(["archived_at", null]);
  });

  it("asks once more after a block of exactly 1000", async () => {
    const { store, queries } = fake((query) => ({
      data: (call(query, "range") as number[])[0] === 0 ? Array(1000).fill(assessmentRow) : [],
    }));
    expect(await store.listAssessments(uuid(2))).toHaveLength(1000);
    expect(queries).toHaveLength(2);
  });

  it("fails the whole list when a later block fails", async () => {
    const { store } = fake((query) =>
      (call(query, "range") as number[])[0] === 0
        ? { data: Array(1000).fill(assessmentRow) }
        : { error: { code: "XX000", message: "boom" }, status: 500 },
    );
    await expect(store.listAssessments(uuid(2))).rejects.toMatchObject({ code: "unknown" });
  });

  it("reads latest results from the view, by class", async () => {
    const { store, queries } = fake(() => ({ data: [assessmentRow] }));
    await store.listLatestAssessments(uuid(9));
    expect(queries[0].table).toBe("latest_assessments");
    expect(call(queries[0], "eq")).toEqual(["class_id", uuid(9)]);
  });

  it("calls a missing row not-found and asks nothing about a malformed id", async () => {
    const { store, queries } = fake(() => ({ data: null }));
    await expect(store.getStudent(uuid(1))).rejects.toMatchObject({ code: "not-found" });
    await expect(store.getStudent("x")).rejects.toMatchObject({ code: "not-found" });
    await store.deleteStudent("x");
    expect(queries).toHaveLength(1);
  });

  it("deletes by id and the account by its function", async () => {
    const { store, queries } = fake(() => ({}));
    await store.deleteText(uuid(1));
    await store.deleteAccount();
    expect(call(queries[0], "eq")).toEqual(["id", uuid(1)]);
    expect(queries[1].table).toBe("rpc:delete_my_account");
  });

  it("never swallows the error of a delete", async () => {
    const { store } = fake(() => ({ error: { code: "XX000" }, status: 500 }));
    await expect(store.deleteClass(uuid(1))).rejects.toBeInstanceOf(StoreError);
    await expect(store.deleteAccount()).rejects.toBeInstanceOf(StoreError);
    await expect(store.exportAll()).rejects.toBeInstanceOf(StoreError);
  });

  it("wraps a thrown failure", async () => {
    const { store } = fake(() => {
      throw new TypeError("Failed to fetch");
    });
    await expect(store.listTexts()).rejects.toMatchObject({ name: "StoreError", code: "unknown" });
  });
});

describe("error table", () => {
  it.each([
    [401, "42501", "unauthenticated"],
    [401, "", "unauthenticated"],
    [400, "PGRST301", "unauthenticated"],
    [400, "PGRST303", "unauthenticated"],
    [409, "23503", "not-found"],
    [403, "42501", "not-found"],
    [400, "23514", "invalid"],
    [400, "22P02", "invalid"],
    [400, "22003", "invalid"],
    [400, "22001", "invalid"],
    [400, "23502", "invalid"],
    [400, "SV001", "limit"],
    [500, "XX000", "unknown"],
    [0, "", "offline"],
  ])("status %i, code %s is %s", (status, code, expected) => {
    expect(toStoreError({ code, message: "m" }, status).code).toBe(expected);
  });

  it("says offline when the browser is offline and nothing answered", () => {
    vi.stubGlobal("navigator", { onLine: false });
    expect(toStoreError({ code: "", message: "TypeError: Failed to fetch" }, 0).code).toBe(
      "offline",
    );
    expect(toStoreError(new TypeError("Failed to fetch")).code).toBe("offline");
    expect(toStoreError({ code: "23514" }, 400).code).toBe("invalid");
  });
});
