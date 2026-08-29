import { nextColor } from "@/lib/colors";
import { id, roomCode } from "@/lib/ids";
import type { ParsedMedia } from "@/lib/media";
import { makeWimmelBoard, minigame, pickMinigame, pickTrivia, pickWord } from "@/lib/minigames";
import { currentTrack, memberById, queueFor } from "@/lib/room-utils";
import { getStore } from "@/lib/store";
import type { MinigameId, Member, Room, Track } from "@/lib/types";

export class RoomError extends Error {
  status: number;
  constructor(message: string, status = 400) {
    super(message);
    this.name = "RoomError";
    this.status = status;
  }
}

function makeMember(name: string, taken: string[], isHost: boolean): Member {
  const now = Date.now();
  return {
    id: id(),
    name: name.trim().slice(0, 24) || "DJ",
    color: nextColor(taken),
    isHost,
    joinedAt: now,
    lastSeen: now,
    cursorSec: 0,
  };
}

function requireMember(room: Room, memberId: string): Member {
  const member = memberById(room, memberId);
  if (!member) throw new RoomError("you are not in this party", 403);
  return member;
}

export async function createRoom(partyName: string, djName: string) {
  const store = getStore();
  const host = makeMember(djName, [], true);
  const room: Room = {
    code: roomCode(),
    name: partyName.trim().slice(0, 40) || "Splashparty",
    createdAt: Date.now(),
    endedAt: null,
    hostId: host.id,
    djId: host.id,
    members: [host],
    tracks: [],
    push: null,
    records: [],
  };
  await store.create(room);
  return { room, memberId: host.id };
}

export async function joinRoom(code: string, name: string) {
  const store = getStore();
  let memberId = "";
  const room = await store.update(code, (draft) => {
    if (draft.endedAt) throw new RoomError("this party is over", 410);
    const member = makeMember(
      name,
      draft.members.map((existing) => existing.color),
      false,
    );
    memberId = member.id;
    draft.members.push(member);
  });
  return { room, memberId };
}

export async function touchMember(code: string, memberId: string) {
  const store = getStore();
  return store.update(code, (draft) => {
    const member = memberById(draft, memberId);
    if (member) member.lastSeen = Date.now();
  });
}

export async function addTrack(code: string, memberId: string, media: ParsedMedia) {
  const store = getStore();
  return store.update(code, (draft) => {
    requireMember(draft, memberId);
    const track: Track = {
      id: id(),
      addedBy: memberId,
      title: media.title,
      source: media.source,
      url: media.url,
      externalId: media.externalId,
      durationSec: null,
      status: "queued",
      shielded: false,
      addedAt: Date.now(),
    };
    draft.tracks.push(track);
  });
}

export async function removeTrack(code: string, memberId: string, trackId: string) {
  const store = getStore();
  return store.update(code, (draft) => {
    const member = requireMember(draft, memberId);
    const track = draft.tracks.find((entry) => entry.id === trackId);
    if (!track) throw new RoomError("track not found", 404);
    if (track.addedBy !== memberId && !member.isHost)
      throw new RoomError("only the pusher or the host can remove a track", 403);

    const wasCurrent = currentTrack(draft)?.id === trackId;
    draft.tracks = draft.tracks.filter((entry) => entry.id !== trackId);
    if (wasCurrent) {
      const dj = memberById(draft, draft.djId);
      if (dj) dj.cursorSec = 0;
    }
  });
}

/** the DJ finished (or skipped) the running track */
export async function advanceTrack(code: string, memberId: string, skipped = false) {
  const store = getStore();
  return store.update(code, (draft) => {
    if (draft.djId !== memberId) throw new RoomError("only the DJ advances the queue", 403);
    const dj = requireMember(draft, memberId);
    const track = currentTrack(draft);
    if (track) {
      const stored = draft.tracks.find((entry) => entry.id === track.id);
      if (stored) stored.status = skipped ? "skipped" : "played";
    }
    dj.cursorSec = 0;
  });
}

/** remember where the DJ's playlist broke off, so it resumes on the next turn */
export async function saveProgress(code: string, memberId: string, seconds: number) {
  const store = getStore();
  return store.update(code, (draft) => {
    const member = memberById(draft, memberId);
    if (member) member.cursorSec = Math.max(0, Math.floor(seconds));
  });
}

export async function startPush(code: string, challengerId: string) {
  const store = getStore();
  return store.update(code, (draft) => {
    requireMember(draft, challengerId);
    if (draft.push && draft.push.phase !== "done")
      throw new RoomError("a push is already running", 409);
    if (draft.djId === challengerId) throw new RoomError("you are already the DJ", 400);

    const track = currentTrack(draft);
    if (track?.shielded)
      throw new RoomError("this track is shielded — it plays through", 409);

    draft.push = {
      id: id(),
      defenderId: draft.djId,
      challengerId,
      phase: "wheel",
      game: null,
      startedAt: Date.now(),
      endsAt: null,
      scores: { [draft.djId]: 0, [challengerId]: 0 },
      finished: [],
      winnerId: null,
      shieldCount: null,
      gameState: {},
    };
  });
}

function initialGameState(game: MinigameId): Record<string, unknown> {
  switch (game) {
    case "trivia":
      return { questions: pickTrivia() };
    case "wimmelbild":
      return { board: makeWimmelBoard() };
    case "montagsmaler":
      return { word: pickWord(), strokes: [], guesses: [] };
    case "rockpaperscissors":
      return { rounds: [] };
    case "coinflip":
      return { flip: Math.random() < 0.5 ? "heads" : "tails", calls: {} };
    default:
      return {};
  }
}

export async function spinGameWheel(code: string, memberId: string) {
  const store = getStore();
  return store.update(code, (draft) => {
    const push = draft.push;
    if (!push || push.phase !== "wheel") throw new RoomError("no wheel to spin", 409);
    if (memberId !== push.defenderId)
      throw new RoomError("the current DJ spins the wheel", 403);

    const game = pickMinigame();
    push.game = game;
    push.phase = "playing";
    push.endsAt = Date.now() + minigame(game).durationSec * 1000;
    push.gameState = initialGameState(game);
  });
}

export async function reportScore(
  code: string,
  memberId: string,
  score: number,
  done: boolean,
) {
  const store = getStore();
  return store.update(code, (draft) => {
    const push = draft.push;
    if (!push || push.phase !== "playing") throw new RoomError("no minigame running", 409);
    if (memberId !== push.defenderId && memberId !== push.challengerId)
      throw new RoomError("you are not playing this round", 403);

    push.scores[memberId] = Math.max(0, Math.round(score));
    if (done && !push.finished.includes(memberId)) push.finished.push(memberId);
    settleIfOver(draft);
  });
}

export async function patchGameState(
  code: string,
  memberId: string,
  patch: Record<string, unknown>,
) {
  const store = getStore();
  return store.update(code, (draft) => {
    const push = draft.push;
    if (!push || push.phase !== "playing") throw new RoomError("no minigame running", 409);
    if (memberId !== push.defenderId && memberId !== push.challengerId)
      throw new RoomError("you are not playing this round", 403);
    push.gameState = { ...push.gameState, ...patch };
  });
}

function settleIfOver(draft: Room) {
  const push = draft.push;
  if (!push || push.phase !== "playing") return;

  const bothDone =
    push.finished.includes(push.defenderId) && push.finished.includes(push.challengerId);
  const timeUp = push.endsAt !== null && Date.now() >= push.endsAt;
  if (!bothDone && !timeUp) return;

  const defenderScore = push.scores[push.defenderId] ?? 0;
  const challengerScore = push.scores[push.challengerId] ?? 0;
  // a tie defends the decks: the DJ keeps playing
  push.winnerId = challengerScore > defenderScore ? push.challengerId : push.defenderId;
  push.phase = "shield";

  if (push.winnerId === push.challengerId) {
    draft.djId = push.challengerId;
  }
}

/** called by any client so a timed-out minigame still resolves */
export async function settlePush(code: string) {
  const store = getStore();
  return store.update(code, (draft) => settleIfOver(draft));
}

export async function spinShieldWheel(code: string, memberId: string) {
  const store = getStore();
  return store.update(code, (draft) => {
    const push = draft.push;
    if (!push || push.phase !== "shield") throw new RoomError("no shield wheel", 409);
    if (memberId !== push.winnerId) throw new RoomError("only the winner spins", 403);

    const shieldCount = 1 + Math.floor(Math.random() * 3);
    push.shieldCount = shieldCount;
    push.phase = "done";

    const winner = requireMember(draft, push.winnerId);
    const upcoming = queueFor(draft, winner.id).slice(0, shieldCount);
    for (const track of upcoming) {
      const stored = draft.tracks.find((entry) => entry.id === track.id);
      if (stored) stored.shielded = true;
    }

    draft.records.push({
      id: push.id,
      game: push.game ?? "coinflip",
      defenderId: push.defenderId,
      challengerId: push.challengerId,
      winnerId: push.winnerId,
      scores: push.scores,
      shieldCount,
      trackTitle: currentTrack(draft)?.title ?? null,
      endedAt: Date.now(),
    });
  });
}

export async function closePush(code: string) {
  const store = getStore();
  return store.update(code, (draft) => {
    if (draft.push?.phase === "done") draft.push = null;
  });
}

export async function endParty(code: string, memberId: string) {
  const store = getStore();
  return store.update(code, (draft) => {
    const member = requireMember(draft, memberId);
    if (!member.isHost) throw new RoomError("only the host can end the party", 403);
    draft.endedAt = Date.now();
    draft.push = null;
  });
}
