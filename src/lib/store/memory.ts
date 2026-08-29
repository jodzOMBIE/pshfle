import type { Room } from "@/lib/types";
import { RoomNotFoundError, type RoomStore } from "./types";

interface Entry {
  room: Room;
  version: number;
}

const globalForStore = globalThis as unknown as {
  __pshflRooms?: Map<string, Entry>;
};

const rooms = (globalForStore.__pshflRooms ??= new Map<string, Entry>());

function clone(room: Room): Room {
  return structuredClone(room);
}

export const memoryStore: RoomStore = {
  async get(code) {
    const entry = rooms.get(code);
    return entry ? clone(entry.room) : null;
  },

  async list() {
    return [...rooms.values()].map((entry) => clone(entry.room));
  },

  async create(room) {
    rooms.set(room.code, { room: clone(room), version: 1 });
    return clone(room);
  },

  async update(code, mutate) {
    const entry = rooms.get(code);
    if (!entry) throw new RoomNotFoundError(code);
    const next = clone(entry.room);
    mutate(next);
    rooms.set(code, { room: next, version: entry.version + 1 });
    return clone(next);
  },

  async version(code) {
    return rooms.get(code)?.version ?? 0;
  },
};
