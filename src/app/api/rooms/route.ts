import { handle } from "@/lib/api";
import { createRoom, RoomError } from "@/lib/room";
import { getStore } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function GET() {
  return handle(async () => {
    const rooms = await getStore().list();
    return {
      rooms: rooms
        .map((room) => ({
          code: room.code,
          name: room.name,
          createdAt: room.createdAt,
          endedAt: room.endedAt,
          members: room.members.length,
          tracks: room.tracks.length,
        }))
        .sort((a, b) => b.createdAt - a.createdAt),
    };
  });
}

export async function POST(request: Request) {
  return handle(async () => {
    const body = (await request.json()) as { partyName?: string; djName?: string };
    if (!body.partyName?.trim()) throw new RoomError("your party needs a name");
    if (!body.djName?.trim()) throw new RoomError("your DJ needs a name");
    return createRoom(body.partyName, body.djName);
  });
}
