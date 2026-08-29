"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Screen, SketchButton, SketchInput } from "@/components/ui";

export default function SplashPage() {
  const router = useRouter();
  const [partyName, setPartyName] = useState("");

  function nameIt() {
    const name = partyName.trim();
    if (!name) return;
    router.push(`/name?party=${encodeURIComponent(name)}`);
  }

  return (
    <Screen>
      <header className="flex items-center justify-between gap-2">
        <SketchButton size="sm" onClick={() => router.push("/parties?filter=past")}>
          Past Parties
        </SketchButton>
        <span className="text-xl font-bold tracking-[0.2em]">PSHFL</span>
        <SketchButton size="sm" onClick={() => router.push("/parties?filter=active")}>
          Active Parties
        </SketchButton>
      </header>

      <div className="sketch flex flex-1 flex-col items-center justify-center gap-6 px-5 text-center">
        <div>
          <h1 className="text-3xl leading-tight font-bold">Give yer party</h1>
          <h1 className="text-3xl leading-tight font-bold marker-underline">a name</h1>
          <p className="mt-3 text-sm text-ink/60">Playlist Abwechslung mit Partygames</p>
        </div>

        <SketchInput
          value={partyName}
          onChange={(event) => setPartyName(event.target.value)}
          onKeyDown={(event) => event.key === "Enter" && nameIt()}
          placeholder="party name"
          maxLength={40}
          autoFocus
          className="text-center"
        />
      </div>

      <SketchButton
        size="lg"
        tone="hot"
        onClick={nameIt}
        disabled={!partyName.trim()}
        className="w-full"
      >
        name it!
      </SketchButton>
    </Screen>
  );
}
