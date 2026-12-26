import { afterEach, describe, expect, it, vi } from "vitest";
import { downloadExport, exportFileName } from "./export";
import { createDemoStore } from "./store.demo";

afterEach(() => vi.restoreAllMocks());

describe("export", () => {
  it("is named by the day in Tashkent", () => {
    expect(exportFileName(new Date("2026-12-24T20:00:00Z"))).toBe("savod360-2026-12-25.json");
  });

  it("downloads a JSON file holding everything, archived pupils included", async () => {
    const store = createDemoStore();
    const [cls] = await store.listClasses();
    const [first] = await store.listStudents(cls.id);
    await store.saveStudents([{ ...first, archivedAt: new Date().toISOString() }]);
    const file = await store.exportAll();

    let blob: Blob | undefined;
    vi.spyOn(URL, "createObjectURL").mockImplementation((value) => {
      blob = value as Blob;
      return "blob:x";
    });
    const link = { href: "", download: "", click: vi.fn(), remove: vi.fn() };
    const doc = { createElement: () => link, body: { append: vi.fn() } };
    downloadExport(file, doc as unknown as Document);

    expect(link.click).toHaveBeenCalledOnce();
    expect(link.href).toBe("blob:x");
    expect(link.download).toMatch(/^savod360-\d{4}-\d{2}-\d{2}\.json$/);
    expect(blob?.type).toBe("application/json");
    const read = JSON.parse(await blob!.text());
    expect(read.format).toBe("savod360");
    expect(read.students).toHaveLength(file.students.length);
    expect(read.students.some((s: { archivedAt: string | null }) => s.archivedAt)).toBe(true);
    expect(read.assessments.length).toBeGreaterThan(0);
  });
});
