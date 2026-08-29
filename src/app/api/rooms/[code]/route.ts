import { handle } from "@/lib/api";
import { settlePush } from "@/lib/room";
import { getStore } from "@/lib/store";

export const dynamic = "force-dynamic";

interface Context {
  params: Promise<{ code: string }>;
}

export async function GET(_request: Request, context: Context) {
  return handle(async () => {
    const { code } = await context.params;
    let room = await getStore().get(code.toUpperCase());
    if (!room) return { room: null };
    // a minigame whose timer ran out resolves on the next read
    if (room.push?.phase === "playing" && room.push.endsAt && Date.now() >= room.push.endsAt) {
      room = await settlePush(room.code);
    }
    return { room };
  });
}
