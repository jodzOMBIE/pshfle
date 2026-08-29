import type { Member, Room, Track } from "@/lib/types";

export function memberById(room: Room, memberId: string | null): Member | null {
  if (!memberId) return null;
  return room.members.find((member) => member.id === memberId) ?? null;
}

export function queueFor(room: Room, memberId: string): Track[] {
  return room.tracks
    .filter((track) => track.addedBy === memberId && track.status === "queued")
    .sort((a, b) => a.addedAt - b.addedAt);
}

export function playedFor(room: Room, memberId: string): Track[] {
  return room.tracks
    .filter((track) => track.addedBy === memberId && track.status !== "queued")
    .sort((a, b) => a.addedAt - b.addedAt);
}

export function currentTrackFor(room: Room, memberId: string): Track | null {
  return queueFor(room, memberId)[0] ?? null;
}

export function currentTrack(room: Room): Track | null {
  return currentTrackFor(room, room.djId);
}

export function trackSum(room: Room): number {
  return room.tracks.filter((track) => track.status === "queued").length;
}

/** the DJ's upcoming tracks that are not shielded can be pushed away */
export function isDangerZone(room: Room, track: Track): boolean {
  return track.addedBy === room.djId && track.status === "queued" && !track.shielded;
}
