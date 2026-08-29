import { handle, memberIdFrom } from "@/lib/api";
import {
  closePush,
  patchGameState,
  reportScore,
  RoomError,
  settlePush,
  spinGameWheel,
  spinShieldWheel,
  startPush,
} from "@/lib/room";

export const dynamic = "force-dynamic";

interface Context {
  params: Promise<{ code: string }>;
}

export async function POST(request: Request, context: Context) {
  return handle(async () => {
    const { code } = await context.params;
    const memberId = memberIdFrom(request);
    const body = (await request.json()) as {
      action?: "start" | "spin" | "score" | "state" | "shield" | "settle" | "close";
      score?: number;
      done?: boolean;
      patch?: Record<string, unknown>;
    };
    const upper = code.toUpperCase();

    switch (body.action) {
      case "start":
        return { room: await startPush(upper, memberId) };
      case "spin":
        return { room: await spinGameWheel(upper, memberId) };
      case "score":
        return {
          room: await reportScore(upper, memberId, body.score ?? 0, body.done ?? false),
        };
      case "state":
        return { room: await patchGameState(upper, memberId, body.patch ?? {}) };
      case "shield":
        return { room: await spinShieldWheel(upper, memberId) };
      case "settle":
        return { room: await settlePush(upper) };
      case "close":
        return { room: await closePush(upper) };
      default:
        throw new RoomError("unknown push action");
    }
  });
}
