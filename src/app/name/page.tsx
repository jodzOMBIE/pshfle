"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { Screen, SketchButton, SketchInput, Spinner } from "@/components/ui";
import { api, saveIdentity } from "@/lib/client";
import type { Room } from "@/lib/types";

function NamingScreen() {
  const router = useRouter();
  const params = useSearchParams();
  const partyName = params.get("party") ?? "Splashparty";
  const [djName, setDjName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function start() {
    if (!djName.trim() || busy) return;
    setBusy(true);
    setError(null);
    try {
      const { room, memberId } = await api<{ room: Room; memberId: string }>("/api/rooms", {
        method: "POST",
        body: { partyName, djName },
      });
      saveIdentity(room.code, { memberId, name: djName.trim() });
      router.replace(`/party/${room.code}`);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "could not start the party");
      setBusy(false);
    }
  }

  return (
    <Screen>
      <header className="flex items-center justify-between">
        <SketchButton size="sm" tone="ghost" onClick={() => router.back()}>
          back
        </SketchButton>
        <span className="text-xl font-bold tracking-[0.2em]">PSHFL</span>
        <span className="w-14" />
      </header>

      <div className="sketch flex flex-1 flex-col items-center justify-center gap-6 px-5 text-center">
        <div>
          <p className="text-xs uppercase tracking-widest text-ink/50">party name</p>
          <h1 className="text-3xl font-bold marker-underline">{partyName}</h1>
        </div>
        <div className="w-full">
          <p className="mb-2 text-sm text-ink/60">your DJ name</p>
          <SketchInput
            value={djName}
            onChange={(event) => setDjName(event.target.value)}
            onKeyDown={(event) => event.key === "Enter" && void start()}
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
        onClick={() => void start()}
        disabled={!djName.trim() || busy}
        className="w-full"
      >
        {busy ? "opening the room…" : "let's go!"}
      </SketchButton>
    </Screen>
  );
}

export default function NamePage() {
  return (
    <Suspense fallback={<Spinner />}>
      <NamingScreen />
    </Suspense>
  );
}
