import { NextResponse } from "next/server";
import { MEMBER_HEADER } from "@/lib/constants";
import { RoomError } from "@/lib/room";
import { RoomNotFoundError } from "@/lib/store";

export function memberIdFrom(request: Request): string {
  const memberId = request.headers.get(MEMBER_HEADER);
  if (!memberId) throw new RoomError("missing member id", 401);
  return memberId;
}

export async function handle<T>(run: () => Promise<T>): Promise<NextResponse> {
  try {
    return NextResponse.json(await run());
  } catch (error) {
    if (error instanceof RoomError)
      return NextResponse.json({ error: error.message }, { status: error.status });
    if (error instanceof RoomNotFoundError)
      return NextResponse.json({ error: "party not found" }, { status: 404 });
    console.error(error);
    return NextResponse.json({ error: "something went wrong" }, { status: 500 });
  }
}
