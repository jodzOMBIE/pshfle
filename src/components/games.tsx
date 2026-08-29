"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { SketchButton, SketchInput } from "@/components/ui";
import type { TriviaQuestion, WimmelBoard } from "@/lib/minigames";
import type { MinigameId, PushState } from "@/lib/types";

export interface GameProps {
  push: PushState;
  meId: string;
  opponentId: string;
  opponentName: string;
  report: (score: number, done?: boolean) => void;
  patch: (patch: Record<string, unknown>) => void;
}

function Hint({ children }: { children: React.ReactNode }) {
  return <p className="text-center text-sm text-ink/60">{children}</p>;
}

function Coinflip({ push, meId, report, patch }: GameProps) {
  const state = push.gameState as { flip?: string; calls?: Record<string, string> };
  const calls = state.calls ?? {};
  const myCall = calls[meId];

  function call(side: "heads" | "tails") {
    patch({ calls: { ...calls, [meId]: side } });
    report(side === state.flip ? 1 : 0, true);
  }

  return (
    <div className="flex flex-col items-center gap-4">
      <div className="text-7xl">{myCall ? (state.flip === "heads" ? "🙂" : "🪙") : "🪙"}</div>
      {myCall ? (
        <Hint>
          you called {myCall} — the coin shows <b>{state.flip}</b>
        </Hint>
      ) : (
        <>
          <Hint>call it in the air</Hint>
          <div className="flex gap-3">
            <SketchButton size="lg" tone="hot" onClick={() => call("heads")}>
              heads
            </SketchButton>
            <SketchButton size="lg" tone="push" onClick={() => call("tails")}>
              tails
            </SketchButton>
          </div>
        </>
      )}
    </div>
  );
}

const RPS = ["rock", "paper", "scissors"] as const;
const RPS_EMOJI: Record<(typeof RPS)[number], string> = {
  rock: "✊",
  paper: "✋",
  scissors: "✌️",
};

function beats(a: string, b: string) {
  return (
    (a === "rock" && b === "scissors") ||
    (a === "paper" && b === "rock") ||
    (a === "scissors" && b === "paper")
  );
}

function RockPaperScissors({ push, meId, opponentId, report, patch }: GameProps) {
  const state = push.gameState as { picks?: Record<string, string[]> };
  const picks = state.picks ?? {};
  const mine = picks[meId] ?? [];
  const theirs = picks[opponentId] ?? [];
  const round = mine.length;
  const decided = Math.min(mine.length, theirs.length);
  let wins = 0;
  for (let index = 0; index < decided; index += 1) {
    if (beats(mine[index], theirs[index])) wins += 1;
  }
  const reportedRef = useRef(-1);

  useEffect(() => {
    if (reportedRef.current === decided) return;
    reportedRef.current = decided;
    report(wins, decided >= 3);
  }, [decided, wins, report]);

  function throwHand(hand: string) {
    patch({ picks: { ...picks, [meId]: [...mine, hand] } });
  }

  return (
    <div className="flex flex-col items-center gap-4">
      <Hint>round {Math.min(round + 1, 3)} of 3</Hint>
      <div className="flex items-center gap-6 text-4xl">
        <span>{mine.at(-1) ? RPS_EMOJI[mine.at(-1) as keyof typeof RPS_EMOJI] : "❔"}</span>
        <span className="text-base text-ink/50">vs</span>
        <span>
          {theirs.length >= mine.length && theirs.at(-1)
            ? RPS_EMOJI[theirs.at(-1) as keyof typeof RPS_EMOJI]
            : "❔"}
        </span>
      </div>
      {round < 3 ? (
        <div className="flex gap-3">
          {RPS.map((hand) => (
            <SketchButton key={hand} size="lg" onClick={() => throwHand(hand)}>
              {RPS_EMOJI[hand]}
            </SketchButton>
          ))}
        </div>
      ) : (
        <Hint>all thrown — waiting for the buzzer</Hint>
      )}
    </div>
  );
}

function Trivia({ push, report }: GameProps) {
  const questions = (push.gameState as { questions?: TriviaQuestion[] }).questions ?? [];
  const [index, setIndex] = useState(0);
  const [score, setScore] = useState(0);
  const question = questions[index];

  function answer(option: number) {
    const next = score + (option === question.answer ? 1 : 0);
    const last = index + 1 >= questions.length;
    setScore(next);
    setIndex(index + 1);
    report(next, last);
  }

  if (!question) return <Hint>done — {score} right. waiting for your rival…</Hint>;

  return (
    <div className="flex flex-col gap-3">
      <Hint>
        question {index + 1}/{questions.length} · {score} right
      </Hint>
      <p className="text-center text-lg font-semibold">{question.question}</p>
      <div className="grid gap-2">
        {question.options.map((option, optionIndex) => (
          <SketchButton key={option} onClick={() => answer(optionIndex)}>
            {option}
          </SketchButton>
        ))}
      </div>
    </div>
  );
}

const DART_THROWS = 5;

function Dart({ report }: GameProps) {
  const [throws, setThrows] = useState<number[]>([]);
  const [angle, setAngle] = useState(0);
  const boardRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const timer = window.setInterval(() => setAngle((value) => (value + 7) % 360), 40);
    return () => window.clearInterval(timer);
  }, []);

  const score = throws.reduce((sum, value) => sum + value, 0);
  const radius = 42;
  const offsetX = Math.cos((angle * Math.PI) / 180) * radius;
  const offsetY = Math.sin((angle * Math.PI) / 180) * radius;

  function shoot(event: React.MouseEvent<HTMLDivElement>) {
    if (throws.length >= DART_THROWS) return;
    const rect = boardRef.current?.getBoundingClientRect();
    if (!rect) return;
    const bullX = rect.left + rect.width / 2 + offsetX;
    const bullY = rect.top + rect.height / 2 + offsetY;
    const distance = Math.hypot(event.clientX - bullX, event.clientY - bullY);
    const points = Math.max(0, Math.round(60 - distance));
    const next = [...throws, points];
    setThrows(next);
    report(
      next.reduce((sum, value) => sum + value, 0),
      next.length >= DART_THROWS,
    );
  }

  return (
    <div className="flex flex-col items-center gap-3">
      <Hint>
        throw {Math.min(throws.length + 1, DART_THROWS)}/{DART_THROWS} · {score} points
      </Hint>
      <div
        ref={boardRef}
        onClick={shoot}
        className="sketch relative h-64 w-64 overflow-hidden"
      >
        <div
          className="absolute left-1/2 top-1/2 flex h-20 w-20 items-center justify-center rounded-full border-4 border-danger"
          style={{ transform: `translate(calc(-50% + ${offsetX}px), calc(-50% + ${offsetY}px))` }}
        >
          <div className="h-8 w-8 rounded-full border-4 border-shield" />
        </div>
      </div>
      <Hint>tap the bullseye — closer is more points</Hint>
    </div>
  );
}

const SLIDES = 3;

function Curling({ report }: GameProps) {
  const [slides, setSlides] = useState<number[]>([]);
  const [power, setPower] = useState(0);
  const [running, setRunning] = useState(true);
  const [stone, setStone] = useState<number | null>(null);

  useEffect(() => {
    if (!running) return;
    const timer = window.setInterval(
      () => setPower((value) => (value >= 100 ? 0 : value + 4)),
      30,
    );
    return () => window.clearInterval(timer);
  }, [running]);

  const score = slides.reduce((sum, value) => sum + value, 0);

  function release() {
    if (!running || slides.length >= SLIDES) return;
    setRunning(false);
    const landed = power;
    setStone(landed);
    const points = Math.max(0, Math.round(50 - Math.abs(70 - landed) * 2));
    const next = [...slides, points];
    setSlides(next);
    report(
      next.reduce((sum, value) => sum + value, 0),
      next.length >= SLIDES,
    );
    window.setTimeout(() => {
      setStone(null);
      setPower(0);
      if (next.length < SLIDES) setRunning(true);
    }, 1200);
  }

  return (
    <div className="flex flex-col items-center gap-3">
      <Hint>
        slide {Math.min(slides.length + 1, SLIDES)}/{SLIDES} · {score} points
      </Hint>
      <div className="sketch relative h-16 w-full overflow-hidden">
        <div className="absolute left-[70%] top-0 h-full w-1 bg-danger" />
        <div className="absolute left-[62%] top-0 h-full w-[16%] bg-push/20" />
        <div
          className="absolute top-1/2 h-8 w-8 -translate-y-1/2 rounded-full border-2 border-ink bg-paper"
          style={{ left: `calc(${stone ?? power}% - 16px)` }}
        />
      </div>
      <SketchButton
        size="lg"
        tone="shield"
        disabled={!running || slides.length >= SLIDES}
        onClick={release}
      >
        release
      </SketchButton>
      <Hint>stop the stone on the house (red line)</Hint>
    </div>
  );
}

function Wimmelbild({ push, report }: GameProps) {
  const board = (push.gameState as { board?: WimmelBoard }).board;
  const [found, setFound] = useState<number[]>([]);

  const cells = board?.cells ?? [];
  const targets = useMemo(() => board?.targetIndexes ?? [], [board]);

  function tap(index: number) {
    if (!targets.includes(index) || found.includes(index)) return;
    const next = [...found, index];
    setFound(next);
    report(next.length, next.length >= targets.length);
  }

  return (
    <div className="flex flex-col items-center gap-2">
      <Hint>
        find all {board?.target} — {found.length}/{targets.length}
      </Hint>
      <div className="grid max-h-[46vh] grid-cols-9 gap-0.5 overflow-y-auto no-scrollbar">
        {cells.map((cell, index) => (
          <button
            key={index}
            onClick={() => tap(index)}
            className={`text-xl leading-none ${found.includes(index) ? "opacity-25" : ""}`}
          >
            {cell}
          </button>
        ))}
      </div>
    </div>
  );
}

type Stroke = [number, number][];

function Montagsmaler({ push, meId, report, patch }: GameProps) {
  const state = push.gameState as { word?: string; strokes?: Stroke[]; guesses?: string[] };
  const isDrawer = meId === push.defenderId;
  const strokes = useMemo(() => state.strokes ?? [], [state.strokes]);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const currentRef = useRef<Stroke>([]);
  const [guess, setGuess] = useState("");
  const [solved, setSolved] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !context) return;
    context.clearRect(0, 0, canvas.width, canvas.height);
    context.strokeStyle = "#171717";
    context.lineWidth = 3;
    context.lineCap = "round";
    for (const stroke of [...strokes, currentRef.current]) {
      context.beginPath();
      stroke.forEach(([x, y], index) => {
        const px = x * canvas.width;
        const py = y * canvas.height;
        if (index === 0) context.moveTo(px, py);
        else context.lineTo(px, py);
      });
      context.stroke();
    }
  }, [strokes]);

  function point(event: React.PointerEvent<HTMLCanvasElement>): [number, number] {
    const rect = event.currentTarget.getBoundingClientRect();
    return [(event.clientX - rect.left) / rect.width, (event.clientY - rect.top) / rect.height];
  }

  function submitGuess() {
    const answer = state.word?.toLowerCase().trim();
    const clean = guess.toLowerCase().trim();
    patch({ guesses: [...(state.guesses ?? []), clean] });
    setGuess("");
    if (clean && answer && clean === answer) {
      setSolved(true);
      report(1, true);
    }
  }

  if (isDrawer) {
    return (
      <div className="flex flex-col items-center gap-2">
        <Hint>
          draw: <b className="text-hot">{state.word}</b>
        </Hint>
        <canvas
          ref={canvasRef}
          width={320}
          height={320}
          className="sketch h-72 w-72 touch-none"
          onPointerDown={(event) => {
            event.currentTarget.setPointerCapture(event.pointerId);
            currentRef.current = [point(event)];
          }}
          onPointerMove={(event) => {
            if (currentRef.current.length === 0) return;
            currentRef.current.push(point(event));
            const canvas = canvasRef.current;
            const context = canvas?.getContext("2d");
            if (!canvas || !context) return;
            const [x, y] = currentRef.current.at(-1) as [number, number];
            context.lineTo(x * canvas.width, y * canvas.height);
            context.stroke();
          }}
          onPointerUp={() => {
            if (currentRef.current.length > 1) {
              patch({ strokes: [...strokes, currentRef.current] });
            }
            currentRef.current = [];
          }}
        />
        <Hint>guesses: {(state.guesses ?? []).slice(-3).join(", ") || "—"}</Hint>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center gap-2">
      <Hint>what is the DJ drawing?</Hint>
      <canvas ref={canvasRef} width={320} height={320} className="sketch h-72 w-72" />
      {solved ? (
        <Hint>
          got it — <b className="text-shield">{state.word}</b>
        </Hint>
      ) : (
        <div className="flex w-full gap-2">
          <SketchInput
            value={guess}
            onChange={(event) => setGuess(event.target.value)}
            onKeyDown={(event) => event.key === "Enter" && submitGuess()}
            placeholder="your guess"
          />
          <SketchButton tone="hot" onClick={submitGuess}>
            guess
          </SketchButton>
        </div>
      )}
    </div>
  );
}

const GAMES: Record<MinigameId, (props: GameProps) => React.ReactElement> = {
  coinflip: Coinflip,
  rockpaperscissors: RockPaperScissors,
  trivia: Trivia,
  dart: Dart,
  curling: Curling,
  wimmelbild: Wimmelbild,
  montagsmaler: Montagsmaler,
};

export function Minigame(props: GameProps & { game: MinigameId }) {
  const Game = GAMES[props.game];
  return <Game {...props} />;
}
