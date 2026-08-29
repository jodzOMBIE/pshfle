import path from "node:path";

export const UPLOAD_DIR = path.join(process.cwd(), ".uploads");

const AUDIO_TYPES: Record<string, string> = {
  ".mp3": "audio/mpeg",
  ".m4a": "audio/mp4",
  ".aac": "audio/aac",
  ".ogg": "audio/ogg",
  ".opus": "audio/ogg",
  ".wav": "audio/wav",
  ".flac": "audio/flac",
  ".webm": "audio/webm",
};

export function contentTypeFor(name: string): string {
  return AUDIO_TYPES[path.extname(name).toLowerCase()] ?? "application/octet-stream";
}
