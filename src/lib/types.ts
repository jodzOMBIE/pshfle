export type TrackSource = "youtube" | "soundcloud" | "spotify" | "file";

export type TrackStatus = "queued" | "played" | "skipped";

export interface Track {
  id: string;
  addedBy: string;
  title: string;
  source: TrackSource;
  url: string;
  externalId: string | null;
  durationSec: number | null;
  status: TrackStatus;
  shielded: boolean;
  addedAt: number;
}

export interface Member {
  id: string;
  name: string;
  color: string;
  isHost: boolean;
  joinedAt: number;
  lastSeen: number;
  /** playback position inside this member's current track, in seconds */
  cursorSec: number;
}

export type MinigameId =
  | "coinflip"
  | "rockpaperscissors"
  | "trivia"
  | "dart"
  | "curling"
  | "wimmelbild"
  | "montagsmaler";

export type PushPhase =
  | "wheel"
  | "playing"
  | "shield"
  | "done";

export interface PushState {
  id: string;
  /** the DJ being challenged */
  defenderId: string;
  /** the member who pressed Push! */
  challengerId: string;
  phase: PushPhase;
  game: MinigameId | null;
  startedAt: number;
  /** epoch ms when the running minigame ends */
  endsAt: number | null;
  scores: Record<string, number>;
  finished: string[];
  winnerId: string | null;
  shieldCount: number | null;
  /** free-form per-game shared state (drawings, rounds, picks, ...) */
  gameState: Record<string, unknown>;
}

export interface RoundRecord {
  id: string;
  game: MinigameId;
  defenderId: string;
  challengerId: string;
  winnerId: string;
  scores: Record<string, number>;
  shieldCount: number;
  trackTitle: string | null;
  endedAt: number;
}

export interface Room {
  code: string;
  name: string;
  createdAt: number;
  endedAt: number | null;
  hostId: string;
  djId: string;
  members: Member[];
  tracks: Track[];
  push: PushState | null;
  records: RoundRecord[];
}

export interface RoomEnvelope {
  room: Room;
  version: number;
}
