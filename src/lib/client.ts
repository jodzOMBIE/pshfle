"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { MEMBER_HEADER } from "@/lib/constants";
import type { Room } from "@/lib/types";

const IDENTITY_KEY = "pshfl.identity";

export interface Identity {
  memberId: string;
  name: string;
}

type IdentityMap = Record<string, Identity>;

function readIdentities(): IdentityMap {
  if (typeof window === "undefined") return {};
  try {
    return JSON.parse(window.localStorage.getItem(IDENTITY_KEY) ?? "{}") as IdentityMap;
  } catch {
    return {};
  }
}

export function getIdentity(code: string): Identity | null {
  return readIdentities()[code.toUpperCase()] ?? null;
}

export function saveIdentity(code: string, identity: Identity) {
  const all = readIdentities();
  all[code.toUpperCase()] = identity;
  window.localStorage.setItem(IDENTITY_KEY, JSON.stringify(all));
}

export function clearIdentity(code: string) {
  const all = readIdentities();
  delete all[code.toUpperCase()];
  window.localStorage.setItem(IDENTITY_KEY, JSON.stringify(all));
}

export class ApiError extends Error {}

export async function api<T>(
  path: string,
  options: { method?: string; body?: unknown; memberId?: string | null } = {},
): Promise<T> {
  const response = await fetch(path, {
    method: options.method ?? "GET",
    headers: {
      "content-type": "application/json",
      ...(options.memberId ? { [MEMBER_HEADER]: options.memberId } : {}),
    },
    body: options.body === undefined ? undefined : JSON.stringify(options.body),
    cache: "no-store",
  });
  const payload = (await response.json()) as T & { error?: string };
  if (!response.ok) throw new ApiError(payload.error ?? "request failed");
  return payload;
}

export interface RoomHandle {
  room: Room | null;
  loading: boolean;
  error: string | null;
  memberId: string | null;
  refresh: () => Promise<void>;
  apply: (room: Room) => void;
}

export function useRoom(code: string, pollMs = 1200): RoomHandle {
  const [room, setRoom] = useState<Room | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [memberId, setMemberId] = useState<string | null>(null);
  const mounted = useRef(true);

  useEffect(() => {
    setMemberId(getIdentity(code)?.memberId ?? null);
  }, [code]);

  const refresh = useCallback(async () => {
    try {
      const { room: next } = await api<{ room: Room | null }>(`/api/rooms/${code}`);
      if (!mounted.current) return;
      setRoom(next);
      setError(next ? null : "party not found");
    } catch (cause) {
      if (mounted.current) setError(cause instanceof Error ? cause.message : "offline");
    } finally {
      if (mounted.current) setLoading(false);
    }
  }, [code]);

  useEffect(() => {
    mounted.current = true;
    void refresh();
    const timer = window.setInterval(() => void refresh(), pollMs);
    return () => {
      mounted.current = false;
      window.clearInterval(timer);
    };
  }, [refresh, pollMs]);

  return { room, loading, error, memberId, refresh, apply: setRoom };
}
