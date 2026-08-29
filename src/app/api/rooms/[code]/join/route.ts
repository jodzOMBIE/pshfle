import { handle } from "@/lib/api";
import { joinRoom, RoomError } from "@/lib/room";

export const dynamic = "force-dynamic";

interface Context {
  params: Promise<{ code: string }>;
}

export async function POST(request: Request, context: Context) {
  return handle(async () => {
    const { code } = await context.params;
    const body = (await request.json()) as { name?: string };
    if (!body.name?.trim()) throw new RoomError("type yer DJ name");
    return joinRoom(code.toUpperCase(), body.name);
  });
}
