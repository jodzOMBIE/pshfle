"use client";

import { useRef, useState } from "react";
import { Sheet, SketchButton, SketchInput } from "@/components/ui";
import { api } from "@/lib/client";
import type { Room } from "@/lib/types";

const SOURCES = [
  { id: "youtube", label: "YT Music Link", hint: "https://youtu.be/…" },
  { id: "spotify", label: "Spotify", hint: "https://open.spotify.com/track/…" },
  { id: "soundcloud", label: "Soundcloud", hint: "https://soundcloud.com/…" },
] as const;

export function AddTrack({
  open,
  code,
  memberId,
  onClose,
  onAdded,
}: {
  open: boolean;
  code: string;
  memberId: string;
  onClose: () => void;
  onAdded: (room: Room) => void;
}) {
  const [source, setSource] = useState<(typeof SOURCES)[number]["id"]>("youtube");
  const [url, setUrl] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  async function push(trackUrl: string, title?: string) {
    setBusy(true);
    setError(null);
    try {
      const { room } = await api<{ room: Room }>(`/api/rooms/${code}/tracks`, {
        method: "POST",
        body: { url: trackUrl, title },
        memberId,
      });
      onAdded(room);
      setUrl("");
      onClose();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "could not add that track");
    } finally {
      setBusy(false);
    }
  }

  async function upload(file: File) {
    setBusy(true);
    setError(null);
    try {
      const form = new FormData();
      form.append("file", file);
      const response = await fetch("/api/upload", { method: "POST", body: form });
      const payload = (await response.json()) as { url?: string; title?: string; error?: string };
      if (!response.ok || !payload.url) throw new Error(payload.error ?? "upload failed");
      await push(new URL(payload.url, window.location.origin).toString(), payload.title);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "upload failed");
      setBusy(false);
    }
  }

  return (
    <Sheet open={open} title="add a track" onClose={onClose}>
      <div className="flex flex-col gap-3">
        <div className="grid grid-cols-3 gap-2">
          {SOURCES.map((item) => (
            <SketchButton
              key={item.id}
              size="sm"
              tone={source === item.id ? "hot" : "ink"}
              onClick={() => setSource(item.id)}
            >
              {item.label}
            </SketchButton>
          ))}
        </div>

        <SketchInput
          value={url}
          onChange={(event) => setUrl(event.target.value)}
          onKeyDown={(event) => event.key === "Enter" && url.trim() && void push(url)}
          placeholder={SOURCES.find((item) => item.id === source)?.hint}
          inputMode="url"
          autoFocus
        />

        <SketchButton
          tone="hot"
          disabled={!url.trim() || busy}
          onClick={() => void push(url)}
        >
          {busy ? "adding…" : "add to my playlist"}
        </SketchButton>

        <div className="flex items-center gap-2 text-xs text-ink/40">
          <span className="h-px flex-1 bg-ink/20" /> or <span className="h-px flex-1 bg-ink/20" />
        </div>

        <input
          ref={fileRef}
          type="file"
          accept="audio/*"
          hidden
          onChange={(event) => {
            const file = event.target.files?.[0];
            event.target.value = "";
            if (file) void upload(file);
          }}
        />
        <SketchButton disabled={busy} onClick={() => fileRef.current?.click()}>
          file upload
        </SketchButton>

        {error ? <p className="text-sm text-danger">{error}</p> : null}
      </div>
    </Sheet>
  );
}
