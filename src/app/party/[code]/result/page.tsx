"use client";

import { useParams, useRouter } from "next/navigation";
import { useState } from "react";
import { Screen, SketchButton, Spinner } from "@/components/ui";
import { api, useRoom } from "@/lib/client";
import { minigame } from "@/lib/minigames";
import { memberById } from "@/lib/room-utils";
import type { Room } from "@/lib/types";

export default function ResultPage() {
  const router = useRouter();
  const params = useParams<{ code: string }>();
  const code = (params.code ?? "").toUpperCase();
  const { room, memberId, apply } = useRoom(code, 4000);
  const [busy, setBusy] = useState(false);

  if (!room) return <Spinner />;

  const played = room.tracks
    .filter((track) => track.status !== "queued")
    .sort((a, b) => a.addedAt - b.addedAt);

  const wins = new Map<string, number>();
  for (const record of room.records) {
    wins.set(record.winnerId, (wins.get(record.winnerId) ?? 0) + 1);
  }
  const champion = [...wins.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;

  async function endParty() {
    if (!memberId || busy) return;
    setBusy(true);
    try {
      const { room: next } = await api<{ room: Room }>(`/api/rooms/${code}/end`, {
        method: "POST",
        memberId,
      });
      apply(next);
    } finally {
      setBusy(false);
    }
  }

  const share = async () => {
    const text = `PSHFL — ${room.name}: ${played.length} tracks, ${room.records.length} minigames, ${
      champion ? `${memberById(room, champion)?.name} on top` : "no hijacks"
    }.`;
    if (navigator.share) await navigator.share({ title: "PSHFL trackrecord", text });
    else await navigator.clipboard.writeText(text);
  };

  return (
    <Screen>
      <header className="flex items-center justify-between gap-2">
        <SketchButton size="sm" tone="ghost" onClick={() => router.back()}>
          ←
        </SketchButton>
        <h1 className="truncate text-xl font-bold marker-underline">trackrecord</h1>
        <span className="w-8" />
      </header>

      <div className="sketch flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto p-3 no-scrollbar">
        <section>
          <h2 className="text-sm font-bold uppercase tracking-widest text-ink/50">songs</h2>
          <ol className="mt-1 space-y-1">
            {played.length === 0 ? (
              <li className="text-xs text-ink/45">nothing played yet</li>
            ) : null}
            {played.map((track, index) => {
              const owner = memberById(room, track.addedBy);
              return (
                <li key={track.id} className="flex gap-2 text-xs">
                  <span className="w-4 shrink-0 text-ink/40">{index + 1}</span>
                  <span className="min-w-0 flex-1 truncate">{track.title}</span>
                  <span className="shrink-0" style={{ color: owner?.color }}>
                    {owner?.name}
                  </span>
                </li>
              );
            })}
          </ol>
        </section>

        <section>
          <h2 className="text-sm font-bold uppercase tracking-widest text-ink/50">minigames</h2>
          <ol className="mt-1 space-y-1">
            {room.records.length === 0 ? (
              <li className="text-xs text-ink/45">no hijacks — the DJ held the decks</li>
            ) : null}
            {room.records.map((record) => {
              const winner = memberById(room, record.winnerId);
              return (
                <li key={record.id} className="flex gap-2 text-xs">
                  <span className="min-w-0 flex-1 truncate">{minigame(record.game).label}</span>
                  <span className="shrink-0" style={{ color: winner?.color }}>
                    {winner?.name} ▲{record.shieldCount}
                  </span>
                  <span className="shrink-0 text-ink/50">
                    {record.scores[record.challengerId] ?? 0}:
                    {record.scores[record.defenderId] ?? 0}
                  </span>
                </li>
              );
            })}
          </ol>
        </section>

        {champion ? (
          <p className="text-center text-lg font-bold" style={{ color: memberById(room, champion)?.color }}>
            🏆 {memberById(room, champion)?.name}
          </p>
        ) : null}
      </div>

      <div className="flex gap-2">
        <SketchButton className="flex-1" tone="hot" onClick={() => void share()}>
          share result
        </SketchButton>
        {room.hostId === memberId && !room.endedAt ? (
          <SketchButton tone="danger" disabled={busy} onClick={() => void endParty()}>
            end party
          </SketchButton>
        ) : null}
      </div>
    </Screen>
  );
}
