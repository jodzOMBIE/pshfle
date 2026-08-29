"use client";

import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Screen, SketchButton, SketchInput } from "@/components/ui";
import { api, getIdentity, saveIdentity } from "@/lib/client";
import type { Room } from "@/lib/types";

export default function JoinPage() {
  const router = useRouter();
  const params = useParams<{ code: string }>();
  const code = (params.code ?? "").toUpperCase();
  const [room, setRoom] = useState<Room | null>(null);
  const [name, setName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (getIdentity(code)) {
      router.replace(`/party/${code}`);
      return;
    }
    void api<{ room: Room | null }>(`/api/rooms/${code}`)
      .then(({ room: found }) => {
        if (!found) setError("that party does not exist");
        else setRoom(found);
      })
      .catch(() => setError("that party does not exist"));
  }, [code, router]);

  async function join() {
    if (!name.trim() || busy) return;
    setBusy(true);
    setError(null);
    try {
      const result = await api<{ room: Room; memberId: string }>(`/api/rooms/${code}/join`, {
        method: "POST",
        body: { name },
      });
      saveIdentity(code, { memberId: result.memberId, name: name.trim() });
      router.replace(`/party/${code}`);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "could not join");
      setBusy(false);
    }
  }

  return (
    <Screen>
      <header className="flex items-center justify-between">
        <SketchButton size="sm" tone="ghost" onClick={() => router.push("/")}>
          back
        </SketchButton>
        <span className="text-xl font-bold tracking-[0.2em]">PSHFL</span>
        <span className="w-12" />
      </header>

      <div className="sketch flex flex-1 flex-col items-center justify-center gap-6 px-5 text-center">
        <div>
          <p className="text-xs uppercase tracking-widest text-ink/50">joining</p>
          <h1 className="text-3xl font-bold marker-underline">{room?.name ?? code}</h1>
          {room ? (
            <p className="mt-2 text-sm text-ink/60">
              {room.members.length} DJs already in the room
            </p>
          ) : null}
        </div>
        <div className="w-full">
          <p className="mb-2 text-sm text-ink/60">your DJ name</p>
          <SketchInput
            value={name}
            onChange={(event) => setName(event.target.value)}
            onKeyDown={(event) => event.key === "Enter" && void join()}
            placeholder="type yer name"
            maxLength={24}
            autoFocus
            className="text-center"
          />
        </div>
        {error ? <p className="text-sm text-danger">{error}</p> : null}
      </div>

      <SketchButton
        size="lg"
        tone="hot"
        onClick={() => void join()}
        disabled={!name.trim() || busy || !room}
        className="w-full"
      >
        {busy ? "joining…" : "join the party"}
      </SketchButton>
    </Screen>
  );
}
