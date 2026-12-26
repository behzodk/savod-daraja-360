import { clsx, type ClassValue } from "clsx";
import { extendTailwindMerge } from "tailwind-merge";

// Without this, tailwind-merge reads `text-small` as a colour and drops it next to `text-ink`.
const twMerge = extendTailwindMerge({
  extend: {
    theme: {
      text: [
        "display",
        "title",
        "heading",
        "lead",
        "body",
        "small",
        "said",
        "reading",
        "reading-child",
        "reading-hero",
        "insight",
      ],
      radius: ["sheet", "mark", "field", "action", "pen", "dock"],
      shadow: ["over"],
      container: ["register", "sheet", "form", "desk"],
    },
  },
});

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
