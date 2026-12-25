import { Loader2 } from "lucide-react";

export function Working({ title }: { title: string }) {
  return (
    <div role="status" className="m-auto px-4 py-16 text-center">
      <Loader2 className="mx-auto size-10 animate-spin text-primary" aria-hidden />
      <p className="mt-5 text-2xl font-bold tracking-tight">{title}</p>
      <p className="mt-2 text-muted-foreground">Bir necha soniya kuting.</p>
    </div>
  );
}
