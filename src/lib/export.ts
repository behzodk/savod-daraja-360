/** Everything the account holds, as a file the teacher can keep. */
import type { ExportFile } from "./types";
import { tashkentDay } from "./up-next";

export const exportFileName = (at: Date): string => `savod360-${tashkentDay(at)}.json`;

export const exportJson = (file: ExportFile): string => JSON.stringify(file, null, 2);

export function downloadExport(file: ExportFile, doc: Document = document): void {
  const url = URL.createObjectURL(new Blob([exportJson(file)], { type: "application/json" }));
  const link = doc.createElement("a");
  link.href = url;
  link.download = exportFileName(new Date(file.exportedAt));
  doc.body.append(link);
  link.click();
  link.remove();
  // Some browsers read the address after the click returns.
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}
