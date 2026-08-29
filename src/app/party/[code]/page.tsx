"use client";

import { useParams, useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { AddTrack } from "@/components/AddTrack";
import { Player } from "@/components/Player";
import { Screen, Sheet, SketchButton, Spinner } from "@/components/ui";
import { api, getIdentity, useRoom } from "@/lib/client";
import { currentTrack, memberById, queueFor, trackSum } from "@/lib/room-utils";
import type { Room, Track } from "@/lib/types";

const SOURCE_LABEL: Record<Track["source"], string> = {
  youtube: "YT",
  spotify: "SP",
  soundcloud: "SC",
  file: "FILE",
};

export default function PartyPage() {
  const router = useRouter();
  const params = useParams<{ code: string }>();
  const code = (params.code ?? "").toUpperCase();
  const { room, loading, error, memberId, apply } = useRoom(code);
  const [selected, setSelected] = useState<string | null>(null);
  const [addOpen, setAddOpen] = useState(false);
  const [openTrack, setOpenTrack] = useState<Track | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!getIdentity(code)) router.replace(`/join/${code}`);
  }, [code, router]);

  useEffect(() => {
    if (room?.push) router.push(`/party/${code}/push`);
  }, [room?.push, code, router]);

  const me = room && memberId ? memberById(room, memberId) : null;
  const dj = room ? memberById(room, room.djId) : null;
  const isDj = !!room && room.djId === memberId;
  const playing = room ? currentTrack(room) : null;

  const list = useMemo(() => {
    if (!room) return [] as Track[];
    if (selected) return queueFor(room, selected);
    return room.tracks
      .filter((track) => track.status === "queued")
      .sort((a, b) => a.addedAt - b.addedAt);
  }, [room, selected]);

  const selectedMember = room && selected ? memberById(room, selected) : null;
  const accent = selectedMember?.color ?? "var(--hot)";

  async function playback(action: "progress" | "ended" | "skip", seconds?: number) {
    if (!memberId) return;
    const { room: next } = await api<{ room: Room }>(`/api/rooms/${code}/playback`, {
      method: "POST",
      body: { action, seconds },
      memberId,
    });
    apply(next);
  }

  async function removeTrack(trackId: string) {
    if (!memberId || busy) return;
    setBusy(true);
    try {
      const { room: next } = await api<{ room: Room }>(
        `/api/rooms/${code}/tracks/${trackId}`,
        { method: "DELETE", memberId },
      );
      apply(next);
      setOpenTrack(null);
    } finally {
      setBusy(false);
    }
  }

  async function startPush() {
    if (!memberId || busy) return;
    setBusy(true);
    try {
      const { room: next } = await api<{ room: Room }>(`/api/rooms/${code}/push`, {
        method: "POST",
        body: { action: "start" },
        memberId,
      });
      apply(next);
      router.push(`/party/${code}/push`);
    } catch (cause) {
      alert(cause instanceof Error ? cause.message : "push failed");
    } finally {
      setBusy(false);
    }
  }

  if (loading && !room) return <Spinner />;
  if (error || !room) return <Spinner label={error ?? "party not found"} />;

  return (
    <Screen>
      <header className="flex items-center justify-between gap-2">
        <SketchButton size="sm" tone="ghost" onClick={() => router.push("/")}>
          ←
        </SketchButton>
        <h1 className="min-w-0 truncate text-xl font-bold marker-underline">{room.name}</h1>
        <SketchButton size="sm" onClick={() => router.push(`/party/${code}/invite`)}>
          invite
        </SketchButton>
      </header>

      <div className="flex items-center justify-between gap-2 text-sm">
        <span className="truncate">
          DJ:{" "}
          <b style={{ color: dj?.color }}>{dj?.name ?? "—"}</b>
          {isDj ? " (you)" : ""}
        </span>
        <button
          onClick={() => router.push(`/party/${code}/result`)}
          className="shrink-0 text-ink/60 underline decoration-dotted"
        >
          tracksum {trackSum(room)}
        </button>
      </div>

      <div className="flex min-h-0 flex-1 gap-2">
        <aside className="flex w-24 shrink-0 flex-col gap-1.5 overflow-y-auto no-scrollbar">
          <button
            onClick={() => setSelected(null)}
            className={`sketch sketch-press px-1 py-1 text-xs font-semibold ${selected ? "" : "bg-hot text-paper"}`}
            style={selected ? undefined : { backgroundColor: "var(--hot)", color: "var(--paper)" }}
          >
            show all
          </button>
          {room.members.map((member) => {
            const active = selected === member.id;
            return (
              <button
                key={member.id}
                onClick={() => setSelected(member.id)}
                style={
                  active
                    ? { backgroundColor: member.color, borderColor: member.color, color: "#fff" }
                    : { borderColor: member.color, color: member.color }
                }
                className="sketch sketch-press truncate px-1 py-1 text-xs font-semibold"
              >
                {member.id === room.djId ? "♪ " : ""}
                {member.name}
                {member.id === memberId ? " *" : ""}
              </button>
            );
          })}
        </aside>

        <section
          className="sketch flex min-w-0 flex-1 flex-col overflow-hidden"
          style={
            selectedMember
              ? { borderColor: accent, backgroundColor: `${selectedMember.color}1f` }
              : undefined
          }
        >
          <div
            className="flex items-center justify-between gap-2 px-2 py-1 text-xs font-semibold"
            style={selectedMember ? { color: accent } : undefined}
          >
            <span className="truncate">
              {selectedMember ? `${selectedMember.name}'s playlist` : "current playlist"}
            </span>
            <span className="shrink-0 opacity-60">{list.length}</span>
          </div>

          <ul className="flex-1 space-y-1.5 overflow-y-auto px-1.5 pb-2 no-scrollbar">
            {list.length === 0 ? (
              <li className="px-2 py-6 text-center text-xs text-ink/45">
                empty — hit “add track”
              </li>
            ) : null}
            {list.map((track) => {
              const owner = memberById(room, track.addedBy);
              const isNow = playing?.id === track.id;
              return (
                <li key={track.id}>
                  <button
                    onClick={() => setOpenTrack(track)}
                    style={{
                      borderColor: owner?.color,
                      backgroundColor: `${owner?.color ?? "#000000"}${isNow ? "33" : "14"}`,
                    }}
                    className="sketch sketch-press flex w-full items-center gap-2 px-2 py-1.5 text-left"
                  >
                    <span
                      className="w-8 shrink-0 text-[10px] font-bold"
                      style={{ color: owner?.color }}
                    >
                      {SOURCE_LABEL[track.source]}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-xs font-semibold leading-tight">
                        {track.title}
                      </span>
                      <span className="block truncate text-[10px] text-ink/50">
                        {owner?.name ?? "?"}
                        {isNow ? " · now playing" : ""}
                      </span>
                    </span>
                    <span className="shrink-0 text-xs">
                      {track.shielded ? (
                        <span className="text-shield" title="shielded">
                          ▲
                        </span>
                      ) : track.addedBy === room.djId ? (
                        <span className="text-danger" title="danger zone">
                          !
                        </span>
                      ) : null}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      </div>

      <Player
        track={playing}
        startSeconds={dj?.cursorSec ?? 0}
        controlling={isDj}
        onEnded={() => {
          if (isDj) void playback("ended");
        }}
        onProgress={(seconds) => void playback("progress", seconds)}
      />

      <div className="flex gap-2">
        <SketchButton className="flex-1" tone="hot" onClick={() => setAddOpen(true)}>
          add track
        </SketchButton>
        {isDj ? (
          <SketchButton tone="ink" onClick={() => void playback("skip")}>
            skip
          </SketchButton>
        ) : (
          <SketchButton tone="push" disabled={busy} onClick={() => void startPush()}>
            Push!
          </SketchButton>
        )}
      </div>

      {me ? (
        <AddTrack
          open={addOpen}
          code={code}
          memberId={me.id}
          onClose={() => setAddOpen(false)}
          onAdded={apply}
        />
      ) : null}

      <Sheet
        open={!!openTrack}
        title={openTrack?.title ?? ""}
        onClose={() => setOpenTrack(null)}
      >
        {openTrack ? (
          <div className="flex flex-col gap-2">
            <p className="text-sm text-ink/60">
              added by {memberById(room, openTrack.addedBy)?.name ?? "?"} ·{" "}
              {openTrack.shielded ? "shielded" : "danger zone"}
            </p>
            <a
              href={openTrack.url}
              target="_blank"
              rel="noreferrer"
              className="sketch px-3 py-2 text-center text-sm font-semibold text-push"
            >
              open original
            </a>
            {openTrack.addedBy === memberId || room.hostId === memberId ? (
              <SketchButton
                tone="danger"
                disabled={busy}
                onClick={() => void removeTrack(openTrack.id)}
              >
                remove from playlist
              </SketchButton>
            ) : null}
          </div>
        ) : null}
      </Sheet>
    </Screen>
  );
}
