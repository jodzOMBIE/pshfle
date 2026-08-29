import { handle, memberIdFrom } from "@/lib/api";
import { advanceTrack, RoomError, saveProgress, touchMember } from "@/lib/room";

export const dynamic = "force-dynamic";

interface Context {
  params: Promise<{ code: string }>;
}

export async function POST(request: Request, context: Context) {
  return handle(async () => {
    const { code } = await context.params;
    const memberId = memberIdFrom(request);
    const body = (await request.json()) as {
      action?: "progress" | "ended" | "skip" | "ping";
      seconds?: number;
    };
    const upper = code.toUpperCase();

    switch (body.action) {
      case "progress":
        return { room: await saveProgress(upper, memberId, body.seconds ?? 0) };
      case "ended":
        return { room: await advanceTrack(upper, memberId, false) };
      case "skip":
        return { room: await advanceTrack(upper, memberId, true) };
      case "ping":
        return { room: await touchMember(upper, memberId) };
      default:
        throw new RoomError("unknown playback action");
    }
  });
}
