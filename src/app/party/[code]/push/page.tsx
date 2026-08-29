"use client";

import { useParams, useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { Minigame } from "@/components/games";
import { Screen, SketchButton, Spinner } from "@/components/ui";
import { api, useRoom } from "@/lib/client";
import { MINIGAMES, minigame } from "@/lib/minigames";
import { memberById } from "@/lib/room-utils";
import type { Room } from "@/lib/types";

const SHIELD_SLOTS = ["x1 trackshield", "x2 trackshield", "x3 trackshield"];

function useCountdown(endsAt: number | null) {
  const [left, setLeft] = useState(() =>
    endsAt ? Math.max(0, Math.ceil((endsAt - Date.now()) / 1000)) : 0,
  );
  useEffect(() => {
    if (!endsAt) return;
    const tick = () => setLeft(Math.max(0, Math.ceil((endsAt - Date.now()) / 1000)));
    tick();
    const timer = window.setInterval(tick, 250);
    return () => window.clearInterval(timer);
  }, [endsAt]);
  return left;
}

export default function PushPage() {
  const router = useRouter();
  const params = useParams<{ code: string }>();
  const code = (params.code ?? "").toUpperCase();
  const { room, memberId, apply, loading } = useRoom(code, 900);
  const [spinning, setSpinning] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const settledRef = useRef(false);

  const push = room?.push ?? null;
  const secondsLeft = useCountdown(push?.phase === "playing" ? push.endsAt : null);

  useEffect(() => {
    if (!loading && room && !room.push) router.replace(`/party/${code}`);
  }, [loading, room, code, router]);

  const call = useCallback(
    async (body: Record<string, unknown>) => {
      if (!memberId) return;
      const { room: next } = await api<{ room: Room }>(`/api/rooms/${code}/push`, {
        method: "POST",
        body,
        memberId,
      });
      apply(next);
    },
    [code, memberId, apply],
  );

  useEffect(() => {
    if (push?.phase !== "playing" || secondsLeft > 0 || settledRef.current) return;
    settledRef.current = true;
    void call({ action: "settle" });
  }, [push?.phase, secondsLeft, call]);

  useEffect(() => {
    if (push?.phase === "playing") settledRef.current = false;
  }, [push?.id, push?.phase]);

  const report = useCallback(
    (score: number, done = false) => void call({ action: "score", score, done }),
    [call],
  );
  const patch = useCallback(
    (patchBody: Record<string, unknown>) => void call({ action: "state", patch: patchBody }),
    [call],
  );

  function spinSlots(labels: string[], action: Record<string, unknown>) {
    if (busy) return;
    setBusy(true);
    let ticks = 0;
    const timer = window.setInterval(() => {
      setSpinning(labels[ticks % labels.length]);
      ticks += 1;
    }, 90);
    window.setTimeout(async () => {
      window.clearInterval(timer);
      setSpinning(null);
      try {
        await call(action);
      } catch (cause) {
        alert(cause instanceof Error ? cause.message : "spin failed");
      } finally {
        setBusy(false);
      }
    }, 1600);
  }

  if (!room || !push) return <Spinner label="pushing…" />;

  const defender = memberById(room, push.defenderId);
  const challenger = memberById(room, push.challengerId);
  const isDefender = memberId === push.defenderId;
  const isChallenger = memberId === push.challengerId;
  const winner = push.winnerId ? memberById(room, push.winnerId) : null;
  const meta = push.game ? minigame(push.game) : null;

  return (
    <Screen>
      <header className="flex items-center justify-between gap-2 text-sm">
        <span className="truncate font-semibold" style={{ color: challenger?.color }}>
          {challenger?.name} <span className="text-ink/50">pushes</span>
        </span>
        <span className="truncate font-semibold" style={{ color: defender?.color }}>
          {defender?.name}
        </span>
      </header>

      {push.phase === "playing" && meta ? (
        <div className="flex items-center justify-between text-sm">
          <span className="font-bold marker-underline">{meta.label}</span>
          <span className={secondsLeft <= 10 ? "text-danger" : "text-ink/60"}>
            {secondsLeft}s
          </span>
          <span>
            {push.scores[push.challengerId] ?? 0} : {push.scores[push.defenderId] ?? 0}
          </span>
        </div>
      ) : null}

      <div className="sketch flex min-h-0 flex-1 flex-col items-center justify-center gap-4 overflow-y-auto p-3 no-scrollbar">
        {push.phase === "wheel" ? (
          <>
            <h1 className="text-center text-2xl font-bold marker-underline">hijack wheel</h1>
            <p className="text-center text-4xl">🎡</p>
            <p className="h-6 text-center text-lg font-semibold text-hot">{spinning ?? ""}</p>
            {isDefender ? (
              <SketchButton
                size="lg"
                tone="hot"
                disabled={busy}
                onClick={() =>
                  spinSlots(
                    MINIGAMES.map((game) => game.label),
                    { action: "spin" },
                  )
                }
              >
                spin the wheel
              </SketchButton>
            ) : (
              <p className="text-center text-sm text-ink/60">
                {defender?.name} spins for a minigame…
              </p>
            )}
          </>
        ) : null}

        {push.phase === "playing" && push.game ? (
          isDefender || isChallenger ? (
            <Minigame
              game={push.game}
              push={push}
              meId={memberId as string}
              opponentId={isDefender ? push.challengerId : push.defenderId}
              opponentName={(isDefender ? challenger?.name : defender?.name) ?? "rival"}
              report={report}
              patch={patch}
            />
          ) : (
            <div className="text-center">
              <p className="text-lg font-semibold">{meta?.label}</p>
              <p className="text-sm text-ink/60">{meta?.tagline}</p>
              <p className="mt-4 text-3xl font-bold">
                {push.scores[push.challengerId] ?? 0} : {push.scores[push.defenderId] ?? 0}
              </p>
            </div>
          )
        ) : null}

        {push.phase === "shield" ? (
          <>
            <h1 className="text-center text-2xl font-bold marker-underline">
              {winner?.name} wins!
            </h1>
            <p className="text-center text-sm text-ink/60">
              safezone wheel — how many tracks play through untouched?
            </p>
            <p className="h-6 text-center text-lg font-semibold text-shield">{spinning ?? ""}</p>
            {memberId === push.winnerId ? (
              <SketchButton
                size="lg"
                tone="shield"
                disabled={busy}
                onClick={() => spinSlots(SHIELD_SLOTS, { action: "shield" })}
              >
                spin the safezone
              </SketchButton>
            ) : (
              <p className="text-center text-sm text-ink/60">{winner?.name} spins the safezone…</p>
            )}
          </>
        ) : null}

        {push.phase === "done" ? (
          <>
            <h1 className="text-center text-2xl font-bold marker-underline">
              {winner?.name} takes the decks
            </h1>
            <p className="text-center text-5xl text-shield">▲ x{push.shieldCount}</p>
            <p className="text-center text-sm text-ink/60">
              {push.shieldCount} track{push.shieldCount === 1 ? "" : "s"} shielded — the rest is
              dangerzone.
            </p>
            <p className="text-center text-sm">
              final {challenger?.name} {push.scores[push.challengerId] ?? 0} : {" "}
              {push.scores[push.defenderId] ?? 0} {defender?.name}
            </p>
            <SketchButton
              size="lg"
              tone="hot"
              disabled={busy}
              onClick={async () => {
                setBusy(true);
                await call({ action: "close" });
                router.replace(`/party/${code}`);
              }}
            >
              back to the party
            </SketchButton>
          </>
        ) : null}
      </div>
    </Screen>
  );
}
