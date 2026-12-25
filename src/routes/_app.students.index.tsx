import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { z } from "zod";
import { Input } from "@/components/ui/input";
import { StudentTable } from "@/components/savod/StudentTable";
import { students, teacher } from "@/lib/savod/data";
import { needIds, needOf, needs } from "@/lib/savod/labels";
import { cn } from "@/lib/utils";

const searchSchema = z.object({ need: z.enum(needIds).optional().catch(undefined) });

export const Route = createFileRoute("/_app/students/")({
  validateSearch: (s) => searchSchema.parse(s),
  head: () => ({ meta: [{ title: "O‘quvchilar · Savod360" }] }),
  component: StudentsPage,
});

function StudentsPage() {
  const { need } = Route.useSearch();
  const [query, setQuery] = useState("");

  const visible = students.filter(
    (s) =>
      (!need || needOf(s.profile) === need) &&
      s.name.toLowerCase().includes(query.trim().toLowerCase()),
  );

  return (
    <>
      <h1 className="text-3xl font-bold">O‘quvchilar</h1>
      <p className="mt-2 text-muted-foreground">
        {teacher.classroom}. O‘quvchini tanlab, uning natijalari va tavsiyalarini oching.
      </p>

      <div className="mt-6 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <nav aria-label="Yordam guruhi" className="flex flex-wrap gap-2">
          {[undefined, ...needIds].map((id) => {
            const count = id
              ? students.filter((s) => needOf(s.profile) === id).length
              : students.length;
            return (
              <Link
                key={id ?? "all"}
                to="/students"
                search={{ need: id }}
                aria-current={need === id ? "true" : undefined}
                className={cn(
                  "inline-flex h-11 items-center gap-2 rounded-md border px-3 text-sm font-medium",
                  need === id
                    ? "border-primary bg-primary text-primary-foreground"
                    : "bg-card hover:bg-accent",
                )}
              >
                {id ? needs[id].label : "Hammasi"}
                <span className="font-normal tabular-nums">{count}</span>
              </Link>
            );
          })}
        </nav>
        <Input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Ism bo‘yicha qidirish"
          aria-label="Ism bo‘yicha qidirish"
          className="h-11 bg-card lg:w-64"
        />
      </div>

      <div className="-mx-4 mt-6 sm:mx-0">
        {visible.length > 0 ? (
          <StudentTable students={visible} caption="O‘quvchilar ro‘yxati" />
        ) : (
          <p className="mx-4 rounded-lg border border-dashed border-input p-6 text-muted-foreground sm:mx-0">
            Bunday o‘quvchi topilmadi. Ismni tekshiring yoki “Hammasi” guruhini tanlang.
          </p>
        )}
      </div>
    </>
  );
}
