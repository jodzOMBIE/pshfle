import type { TrackSource } from "@/lib/types";

export interface ParsedMedia {
  source: TrackSource;
  externalId: string | null;
  url: string;
  title: string;
}

function youtubeId(url: URL): string | null {
  if (url.hostname.endsWith("youtu.be")) return url.pathname.slice(1) || null;
  if (!url.hostname.includes("youtube.com")) return null;
  const v = url.searchParams.get("v");
  if (v) return v;
  const match = url.pathname.match(/\/(embed|shorts|live)\/([\w-]+)/);
  return match ? match[2] : null;
}

function detect(url: URL): { source: TrackSource; externalId: string | null } {
  const ytId = youtubeId(url);
  if (ytId) return { source: "youtube", externalId: ytId };
  if (url.hostname.includes("soundcloud.com"))
    return { source: "soundcloud", externalId: null };
  if (url.hostname.includes("spotify.com"))
    return { source: "spotify", externalId: url.pathname.split("/").pop() ?? null };
  return { source: "file", externalId: null };
}

const OEMBED_ENDPOINTS: Partial<Record<TrackSource, (url: string) => string>> = {
  youtube: (url) =>
    `https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(url)}`,
  soundcloud: (url) =>
    `https://soundcloud.com/oembed?format=json&url=${encodeURIComponent(url)}`,
  spotify: (url) =>
    `https://open.spotify.com/oembed?url=${encodeURIComponent(url)}`,
};

async function fetchTitle(source: TrackSource, url: string): Promise<string | null> {
  const endpoint = OEMBED_ENDPOINTS[source]?.(url);
  if (!endpoint) return null;
  try {
    const response = await fetch(endpoint, { signal: AbortSignal.timeout(5000) });
    if (!response.ok) return null;
    const payload = (await response.json()) as { title?: string };
    return payload.title?.trim() || null;
  } catch {
    return null;
  }
}

export async function parseMedia(
  rawUrl: string,
  fallbackTitle?: string,
): Promise<ParsedMedia | null> {
  let url: URL;
  try {
    url = new URL(rawUrl.trim());
  } catch {
    return null;
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") return null;

  const { source, externalId } = detect(url);
  const title =
    fallbackTitle?.trim() ||
    (await fetchTitle(source, url.toString())) ||
    url.hostname.replace(/^www\./, "");

  return { source, externalId, url: url.toString(), title };
}

export function embedUrl(
  source: TrackSource,
  externalId: string | null,
  url: string,
): string | null {
  switch (source) {
    case "youtube":
      return externalId
        ? `https://www.youtube-nocookie.com/embed/${externalId}?enablejsapi=1&autoplay=1&playsinline=1`
        : null;
    case "soundcloud":
      return `https://w.soundcloud.com/player/?url=${encodeURIComponent(url)}&auto_play=true`;
    case "spotify": {
      const path = new URL(url).pathname.replace(/^\//, "");
      return `https://open.spotify.com/embed/${path}`;
    }
    default:
      return null;
  }
}
