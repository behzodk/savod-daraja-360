import { MutationObserver, QueryClient } from "@tanstack/react-query";
import { describe, expect, it } from "vitest";
import { mutations, queries } from "./queries";
import { createDemoStore } from "./store.demo";

async function setup() {
  const store = createDemoStore();
  const client = new QueryClient();
  const q = queries(store, "demo");
  const m = mutations(store, "demo", client);
  const [room] = await client.fetchQuery(q.classes());
  const pupils = await client.fetchQuery(q.students(room.id));
  const results = await client.fetchQuery(q.latest(room.id));
  await client.fetchQuery(q.texts());
  const stale = (queryKey: readonly unknown[]) => client.getQueryState(queryKey)?.isInvalidated;
  return { store, client, q, m, room, pupils, results, stale };
}

const run = <V, D>(
  client: QueryClient,
  options: { mutationFn: (value: V) => Promise<D> },
  value: V,
) => new MutationObserver(client, options).mutate(value);

describe("queries", () => {
  it("starts every key with the space", () => {
    const q = queries(createDemoStore(), "demo");
    const all = [
      q.profile(),
      q.classes(),
      q.students("c"),
      q.student("s"),
      q.texts(),
      q.latest("c"),
      q.assessments("s"),
      q.assessment("a"),
    ];
    for (const { queryKey } of all) expect(queryKey[0]).toBe("demo");
  });

  it("puts a saved result in its key and invalidates the result lists only", async () => {
    const { client, q, m, room, results, stale } = await setup();
    const saved = await run(client, m.saveAssessment, { ...results[0], note: "n" });
    expect(client.getQueryData(q.assessment(saved.id).queryKey)).toEqual(saved);
    expect(stale(q.latest(room.id).queryKey)).toBe(true);
    expect(stale(q.students(room.id).queryKey)).toBe(false);
  });

  it("invalidates pupils and latest results when a pupil is saved", async () => {
    const { client, q, m, room, pupils, stale } = await setup();
    await run(client, m.saveStudents, [{ ...pupils[0], name: "Yangi" }]);
    expect(client.getQueryData(q.student(pupils[0].id).queryKey)?.name).toBe("Yangi");
    expect(stale(q.students(room.id).queryKey)).toBe(true);
    expect(stale(q.latest(room.id).queryKey)).toBe(true);
    expect(stale(q.texts().queryKey)).toBe(false);
  });

  it("forgets a deleted result", async () => {
    const { client, q, m, results } = await setup();
    await client.fetchQuery(q.assessment(results[0].id));
    await run(client, m.deleteAssessment, results[0].id);
    expect(client.getQueryData(q.assessment(results[0].id).queryKey)).toBeUndefined();
  });

  it("clears the cache when the account is deleted", async () => {
    const { client, m } = await setup();
    await run(client, m.deleteAccount, undefined as void);
    expect(client.getQueryCache().getAll()).toEqual([]);
  });
});
