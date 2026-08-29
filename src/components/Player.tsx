"use client";

import { useEffect, useRef, useState } from "react";
import { embedUrl } from "@/lib/media";
import type { Track } from "@/lib/types";

interface YouTubePlayer {
  destroy: () => void;
  getCurrentTime: () => number;
  playVideo: () => void;
  pauseVideo: () => void;
}

interface YouTubeApi {
  Player: new (
    element: HTMLElement,
    options: {
      videoId: string;
      playerVars: Record<string, string | number>;
      events: {
        onReady?: () => void;
        onStateChange?: (event: { data: number }) => void;
      };
    },
  ) => YouTubePlayer;
  PlayerState: { ENDED: number };
}

declare global {
  interface Window {
    YT?: YouTubeApi;
    onYouTubeIframeAPIReady?: () => void;
  }
}

let apiPromise: Promise<YouTubeApi> | null = null;

function loadYouTubeApi(): Promise<YouTubeApi> {
  apiPromise ??= new Promise<YouTubeApi>((resolve) => {
    if (window.YT?.Player) {
      resolve(window.YT);
      return;
    }
    const script = document.createElement("script");
    script.src = "https://www.youtube.com/iframe_api";
    window.onYouTubeIframeAPIReady = () => resolve(window.YT as YouTubeApi);
    document.head.append(script);
  });
  return apiPromise;
}

export function Player({
  track,
  startSeconds,
  controlling,
  onEnded,
  onProgress,
}: {
  track: Track | null;
  startSeconds: number;
  /** only the DJ's device advances the shared queue */
  controlling: boolean;
  onEnded: () => void;
  onProgress: (seconds: number) => void;
}) {
  const mountRef = useRef<HTMLDivElement>(null);
  const playerRef = useRef<YouTubePlayer | null>(null);
  const endedRef = useRef(onEnded);
  const progressRef = useRef(onProgress);
  const [ready, setReady] = useState(false);

  endedRef.current = onEnded;
  progressRef.current = onProgress;

  const videoId = track?.source === "youtube" ? track.externalId : null;

  useEffect(() => {
    if (!videoId || !mountRef.current) return;
    let cancelled = false;
    let player: YouTubePlayer | null = null;

    void loadYouTubeApi().then((api) => {
      if (cancelled || !mountRef.current) return;
      const host = document.createElement("div");
      mountRef.current.replaceChildren(host);
      player = new api.Player(host, {
        videoId,
        playerVars: {
          autoplay: 1,
          playsinline: 1,
          rel: 0,
          modestbranding: 1,
          start: Math.max(0, Math.floor(startSeconds)),
        },
        events: {
          onReady: () => setReady(true),
          onStateChange: (event) => {
            if (event.data === api.PlayerState.ENDED) endedRef.current();
          },
        },
      });
      playerRef.current = player;
    });

    return () => {
      cancelled = true;
      setReady(false);
      playerRef.current = null;
      player?.destroy();
    };
    // startSeconds is only an entry point: changing it must not remount the player
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [videoId]);

  useEffect(() => {
    if (!ready || !controlling) return;
    const timer = window.setInterval(() => {
      const seconds = playerRef.current?.getCurrentTime();
      if (typeof seconds === "number") progressRef.current(seconds);
    }, 5000);
    return () => window.clearInterval(timer);
  }, [ready, controlling]);

  if (!track) {
    return (
      <div className="sketch flex h-24 items-center justify-center text-sm text-ink/50">
        no track in the queue — add one
      </div>
    );
  }

  if (videoId) {
    return <div ref={mountRef} className="sketch aspect-video w-full overflow-hidden" />;
  }

  if (track.source === "file") {
    return (
      <div className="sketch flex flex-col gap-2 px-3 py-2">
        <span className="truncate text-sm font-semibold">{track.title}</span>
        <audio
          key={track.id}
          src={track.url}
          controls
          autoPlay
          className="w-full"
          onEnded={() => endedRef.current()}
          onTimeUpdate={(event) => {
            if (!controlling) return;
            const seconds = event.currentTarget.currentTime;
            if (Math.floor(seconds) % 5 === 0) progressRef.current(seconds);
          }}
        />
      </div>
    );
  }

  const fallback = embedUrl(track.source, track.externalId, track.url);
  if (fallback) {
    return (
      <iframe
        title={track.title}
        src={fallback}
        allow="autoplay; encrypted-media; clipboard-write"
        className="sketch h-32 w-full"
      />
    );
  }

  return (
    <div className="sketch flex h-24 flex-col items-center justify-center gap-1 px-3 text-center">
      <span className="truncate text-sm font-semibold">{track.title}</span>
      <a
        href={track.url}
        target="_blank"
        rel="noreferrer"
        className="text-xs text-push underline"
      >
        open externally
      </a>
    </div>
  );
}
