import { memoryStore } from "./memory";
import { postgresStore } from "./postgres";
import type { RoomStore } from "./types";

export function getStore(): RoomStore {
  return process.env.DATABASE_URL ? postgresStore : memoryStore;
}

export { ConflictError, RoomNotFoundError } from "./types";
export type { RoomStore } from "./types";
