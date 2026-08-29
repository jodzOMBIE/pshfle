"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { Screen, SketchButton, Spinner } from "@/components/ui";
import { api } from "@/lib/client";

interface RoomSummary {
  code: string;
  name: string;
  createdAt: number;
  endedAt: number | null;
  members: number;
  tracks: number;
}

function PartyList() {
  const router = useRouter();
  const params = useSearchParams();
  const filter = params.get("filter") === "past" ? "past" : "active";
  const [rooms, setRooms] = useState<RoomSummary[] | null>(null);

  useEffect(() => {
    void api<{ rooms: RoomSummary[] }>("/api/rooms").then(({ rooms: all }) => setRooms(all));
  }, []);

  const shown = (rooms ?? []).filter((room) =>
    filter === "past" ? room.endedAt !== null : room.endedAt === null,
  );

  return (
    <Screen>
      <header className="flex items-center justify-between gap-2">
        <SketchButton size="sm" tone="ghost" onClick={() => router.push("/")}>
          back
        </SketchButton>
        <span className="text-xl font-bold tracking-[0.2em]">PSHFL</span>
        <span className="w-12" />
      </header>

      <div className="flex gap-2">
        <SketchButton
          size="sm"
          tone={filter === "active" ? "hot" : "ink"}
          className="flex-1"
          onClick={() => router.replace("/parties?filter=active")}
        >
          Active Parties
        </SketchButton>
        <SketchButton
          size="sm"
          tone={filter === "past" ? "hot" : "ink"}
          className="flex-1"
          onClick={() => router.replace("/parties?filter=past")}
        >
          Past Parties
        </SketchButton>
      </div>

      <div className="sketch flex-1 overflow-y-auto p-2 no-scrollbar">
        {rooms === null ? <Spinner /> : null}
        {rooms !== null && shown.length === 0 ? (
          <p className="p-6 text-center text-sm text-ink/50">
            {filter === "past" ? "no parties finished yet" : "nothing running — start one!"}
          </p>
        ) : null}
        <ul className="flex flex-col gap-2">
          {shown.map((room) => (
            <li key={room.code}>
              <button
                onClick={() =>
                  router.push(room.endedAt ? `/party/${room.code}/result` : `/join/${room.code}`)
                }
                className="sketch sketch-press flex w-full items-center justify-between gap-3 px-3 py-2 text-left"
              >
                <span className="min-w-0">
                  <span className="block truncate font-semibold">{room.name}</span>
                  <span className="block text-xs text-ink/50">
                    {room.members} DJs · {room.tracks} tracks
                  </span>
                </span>
                <span className="shrink-0 text-sm tracking-widest text-ink/60">{room.code}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </Screen>
  );
}

export default function PartiesPage() {
  return (
    <Suspense fallback={<Spinner />}>
      <PartyList />
    </Suspense>
  );
}
