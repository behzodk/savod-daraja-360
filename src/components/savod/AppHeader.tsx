import { Link } from "@tanstack/react-router";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { teacher } from "@/lib/savod/data";
import { SavodLogo } from "./SavodLogo";

const items = [
  { to: "/dashboard", label: "Bosh sahifa" },
  { to: "/students", label: "O‘quvchilar" },
] as const;

export function AppHeader() {
  return (
    <header className="sticky top-0 z-20 border-b bg-card print:hidden">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-8 px-4 sm:px-6">
        <div className="flex h-16 items-center">
          <SavodLogo />
        </div>
        <nav
          aria-label="Asosiy"
          className="order-last -mx-4 flex w-screen border-t px-4 sm:order-none sm:mx-0 sm:w-auto sm:border-0 sm:px-0"
        >
          {items.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              className="flex h-12 items-center border-b-2 border-transparent px-3 text-sm font-medium text-muted-foreground hover:text-foreground aria-[current=page]:border-primary aria-[current=page]:text-foreground sm:h-16"
            >
              {item.label}
            </Link>
          ))}
        </nav>
        <div className="ml-auto hidden text-right text-sm leading-tight lg:block">
          <div className="font-medium">{teacher.name}</div>
          <div className="text-muted-foreground">
            {teacher.school}, {teacher.classroom}
          </div>
        </div>
        <Button asChild className="ml-auto lg:ml-0">
          <Link to="/assessment/setup">
            <Plus aria-hidden /> Yangi baholash
          </Link>
        </Button>
      </div>
    </header>
  );
}
