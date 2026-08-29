import { handle, memberIdFrom } from "@/lib/api";
import { removeTrack } from "@/lib/room";

export const dynamic = "force-dynamic";

interface Context {
  params: Promise<{ code: string; trackId: string }>;
}

export async function DELETE(request: Request, context: Context) {
  return handle(async () => {
    const { code, trackId } = await context.params;
    const memberId = memberIdFrom(request);
    const room = await removeTrack(code.toUpperCase(), memberId, trackId);
    return { room };
  });
}
