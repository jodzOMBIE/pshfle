import type { Room } from "@/lib/types";

export interface RoomStore {
  get(code: string): Promise<Room | null>;
  list(): Promise<Room[]>;
  create(room: Room): Promise<Room>;
  /** read-modify-write with retry on concurrent writes */
  update(code: string, mutate: (room: Room) => void): Promise<Room>;
  version(code: string): Promise<number>;
}

export class RoomNotFoundError extends Error {
  constructor(code: string) {
    super(`room ${code} not found`);
    this.name = "RoomNotFoundError";
  }
}

export class ConflictError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ConflictError";
  }
}
