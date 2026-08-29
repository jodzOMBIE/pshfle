import { handle, memberIdFrom } from "@/lib/api";
import { parseMedia } from "@/lib/media";
import { addTrack, RoomError } from "@/lib/room";

export const dynamic = "force-dynamic";

interface Context {
  params: Promise<{ code: string }>;
}

export async function POST(request: Request, context: Context) {
  return handle(async () => {
    const { code } = await context.params;
    const memberId = memberIdFrom(request);
    const body = (await request.json()) as { url?: string; title?: string };
    if (!body.url?.trim()) throw new RoomError("paste a track link");

    const media = await parseMedia(body.url, body.title);
    if (!media) throw new RoomError("that link does not look like a track");

    const room = await addTrack(code.toUpperCase(), memberId, media);
    return { room };
  });
}
