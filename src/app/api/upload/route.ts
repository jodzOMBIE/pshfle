import { randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { put } from "@vercel/blob";
import { handle } from "@/lib/api";
import { UPLOAD_DIR } from "@/lib/uploads";

const MAX_BYTES = 25 * 1024 * 1024;

export async function POST(request: Request) {
  return handle(async () => {
    const form = await request.formData();
    const file = form.get("file");
    if (!(file instanceof File)) throw new Error("file is required");
    if (file.size > MAX_BYTES) throw new Error("file is larger than 25 MB");

    const safeName = `${randomUUID()}-${file.name.replace(/[^\w.-]+/g, "_")}`;

    if (process.env.BLOB_READ_WRITE_TOKEN) {
      const blob = await put(`pshfl/${safeName}`, file, { access: "public" });
      return { url: blob.url, title: file.name };
    }

    await mkdir(UPLOAD_DIR, { recursive: true });
    await writeFile(
      path.join(UPLOAD_DIR, safeName),
      Buffer.from(await file.arrayBuffer()),
    );
    return { url: `/api/files/${safeName}`, title: file.name };
  });
}
