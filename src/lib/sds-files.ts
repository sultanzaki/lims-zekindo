import { createHash } from "crypto";
import { putPdf, r2Configured } from "@/lib/r2";

// Vercel rejects request bodies above 4.5 MB.
export const MAX_SDS_BYTES = 4 * 1024 * 1024;

export async function storeSdsPdf(file: File): Promise<{ storageKey: string; md5: string; fileSize: number } | { error: string }> {
  if (!r2Configured()) return { error: "File storage (R2) is not configured yet." };
  if (file.size > MAX_SDS_BYTES) return { error: "The file is larger than 4 MB." };
  const body = Buffer.from(await file.arrayBuffer());
  if (body.subarray(0, 5).toString("latin1") !== "%PDF-") return { error: "Only PDF files are accepted." };
  const md5 = createHash("md5").update(body).digest("hex");
  const storageKey = `sds/${md5}.pdf`;
  await putPdf(storageKey, body);
  return { storageKey, md5, fileSize: body.length };
}
