import { handle, memberIdFrom } from "@/lib/api";
import { endParty } from "@/lib/room";

export const dynamic = "force-dynamic";

interface Context {
  params: Promise<{ code: string }>;
}

export async function POST(request: Request, context: Context) {
  return handle(async () => {
    const { code } = await context.params;
    const memberId = memberIdFrom(request);
    return { room: await endParty(code.toUpperCase(), memberId) };
  });
}
