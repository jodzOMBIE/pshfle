import { Pool } from "pg";
import type { Room } from "@/lib/types";
import { ConflictError, RoomNotFoundError, type RoomStore } from "./types";

const globalForPool = globalThis as unknown as { __pshflPool?: Pool };

function getPool(): Pool {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) throw new Error("DATABASE_URL is not set");
  globalForPool.__pshflPool ??= new Pool({
    connectionString,
    ssl: connectionString.includes("sslmode=disable")
      ? undefined
      : { rejectUnauthorized: false },
    max: 3,
  });
  return globalForPool.__pshflPool;
}

let schemaReady: Promise<void> | null = null;

function ensureSchema(): Promise<void> {
  schemaReady ??= getPool()
    .query(
      `create table if not exists pshfl_rooms (
         code text primary key,
         data jsonb not null,
         version integer not null default 1,
         updated_at timestamptz not null default now()
       )`,
    )
    .then(() => undefined);
  return schemaReady;
}

export const postgresStore: RoomStore = {
  async get(code) {
    await ensureSchema();
    const result = await getPool().query<{ data: Room }>(
      "select data from pshfl_rooms where code = $1",
      [code],
    );
    return result.rows[0]?.data ?? null;
  },

  async list() {
    await ensureSchema();
    const result = await getPool().query<{ data: Room }>(
      "select data from pshfl_rooms order by updated_at desc limit 100",
    );
    return result.rows.map((row) => row.data);
  },

  async create(room) {
    await ensureSchema();
    await getPool().query(
      "insert into pshfl_rooms (code, data) values ($1, $2)",
      [room.code, room],
    );
    return room;
  },

  async update(code, mutate) {
    await ensureSchema();
    for (let attempt = 0; attempt < 5; attempt += 1) {
      const current = await getPool().query<{ data: Room; version: number }>(
        "select data, version from pshfl_rooms where code = $1",
        [code],
      );
      const row = current.rows[0];
      if (!row) throw new RoomNotFoundError(code);
      const next = structuredClone(row.data);
      mutate(next);
      const written = await getPool().query(
        `update pshfl_rooms
           set data = $1, version = version + 1, updated_at = now()
         where code = $2 and version = $3`,
        [next, code, row.version],
      );
      if (written.rowCount === 1) return next;
    }
    throw new ConflictError(`could not update room ${code}`);
  },

  async version(code) {
    await ensureSchema();
    const result = await getPool().query<{ version: number }>(
      "select version from pshfl_rooms where code = $1",
      [code],
    );
    return result.rows[0]?.version ?? 0;
  },
};
