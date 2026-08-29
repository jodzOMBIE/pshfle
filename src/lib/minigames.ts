import type { MinigameId } from "@/lib/types";

export interface MinigameMeta {
  id: MinigameId;
  label: string;
  tagline: string;
  durationSec: number;
}

export const MINIGAMES: MinigameMeta[] = [
  {
    id: "coinflip",
    label: "Coinflip",
    tagline: "Call it. Pure luck, no mercy.",
    durationSec: 30,
  },
  {
    id: "rockpaperscissors",
    label: "Rock Paper Scissors",
    tagline: "Best of three throws.",
    durationSec: 60,
  },
  {
    id: "trivia",
    label: "Trivia",
    tagline: "Most right answers before the buzzer.",
    durationSec: 120,
  },
  {
    id: "dart",
    label: "Dart",
    tagline: "Tap the moving board, closer to the bull is better.",
    durationSec: 90,
  },
  {
    id: "curling",
    label: "Curling",
    tagline: "Three slides, land the stone on the house.",
    durationSec: 120,
  },
  {
    id: "wimmelbild",
    label: "Wimmelbild",
    tagline: "Find the odd ones in the crowd.",
    durationSec: 120,
  },
  {
    id: "montagsmaler",
    label: "Montagsmaler",
    tagline: "The DJ draws, the hijacker guesses.",
    durationSec: 180,
  },
];

export function minigame(id: MinigameId): MinigameMeta {
  const found = MINIGAMES.find((game) => game.id === id);
  if (!found) throw new Error(`unknown minigame ${id}`);
  return found;
}

export interface TriviaQuestion {
  question: string;
  options: string[];
  answer: number;
}

export const TRIVIA: TriviaQuestion[] = [
  {
    question: "Which band released 'Waters of Nazareth'?",
    options: ["Justice", "Daft Punk", "Vitalic", "Boys Noize"],
    answer: 0,
  },
  {
    question: "'Big Beat' is most associated with which city?",
    options: ["Berlin", "Brighton", "Detroit", "Ibiza"],
    answer: 1,
  },
  {
    question: "How many keys does a standard piano have?",
    options: ["76", "84", "88", "92"],
    answer: 2,
  },
  {
    question: "Which format stores music on a spiral groove?",
    options: ["MiniDisc", "Vinyl", "DAT", "Cassette"],
    answer: 1,
  },
  {
    question: "BPM stands for…",
    options: ["Bass per Minute", "Beats per Minute", "Bars per Measure", "Break per Mix"],
    answer: 1,
  },
  {
    question: "Which duo wore robot helmets on stage?",
    options: ["The Chemical Brothers", "Underworld", "Daft Punk", "Orbital"],
    answer: 2,
  },
  {
    question: "Kraftwerk formed in which German city?",
    options: ["Düsseldorf", "Hamburg", "Munich", "Cologne"],
    answer: 0,
  },
  {
    question: "A 'crossfader' sits on a…",
    options: ["Guitar amp", "DJ mixer", "Drum machine", "Turntable platter"],
    answer: 1,
  },
  {
    question: "Which genre is built around the Amen break?",
    options: ["Trance", "Drum and bass", "Dub techno", "Synthpop"],
    answer: 1,
  },
  {
    question: "The Roland TB-303 is famous for…",
    options: ["Acid basslines", "Vocoders", "Piano chords", "Vinyl scratching"],
    answer: 0,
  },
  {
    question: "'The Kills' are a duo from…",
    options: ["Sweden", "US/UK", "Australia", "Canada"],
    answer: 1,
  },
  {
    question: "Which speed do most 12-inch singles run at?",
    options: ["33 1/3 rpm", "45 rpm", "78 rpm", "60 rpm"],
    answer: 1,
  },
  {
    question: "House music is named after which club?",
    options: ["Berghain", "The Warehouse", "Hacienda", "Paradise Garage"],
    answer: 1,
  },
  {
    question: "What does 'a cappella' mean in a DJ set?",
    options: ["Vocals only", "Drums only", "Instrumental", "Double speed"],
    answer: 0,
  },
  {
    question: "Which key change is a 'perfect fifth' up from C?",
    options: ["F", "G", "A", "D"],
    answer: 1,
  },
  {
    question: "Who produced under the name Aphex Twin?",
    options: ["Tom Jenkinson", "Richard D. James", "Mike Paradinas", "Luke Vibert"],
    answer: 1,
  },
  {
    question: "A 'drop' usually follows a…",
    options: ["Build-up", "Outro", "Bridge loop", "Fade-in"],
    answer: 0,
  },
  {
    question: "Which of these is NOT a streaming service?",
    options: ["Tidal", "Deezer", "Sonos", "Qobuz"],
    answer: 2,
  },
  {
    question: "David Caretta is known for which sound?",
    options: ["Electroclash", "Bossa nova", "Grime", "Bluegrass"],
    answer: 0,
  },
  {
    question: "How long is a standard radio edit, roughly?",
    options: ["1 minute", "3 minutes", "7 minutes", "10 minutes"],
    answer: 1,
  },
];

export const DRAW_WORDS = [
  "turntable",
  "boombox",
  "disco ball",
  "vinyl crate",
  "headphones",
  "microphone",
  "smoke machine",
  "dance floor",
  "cassette",
  "speaker stack",
  "guitar amp",
  "karaoke",
  "confetti",
  "afterparty",
  "kick drum",
];

export const WIMMEL_DECOYS = ["🎵", "🎶", "🎧", "🎤", "🎸", "🥁", "📀", "💿", "📻"];
export const WIMMEL_TARGETS = ["🦩", "🚀", "🍕", "👾", "🐙", "🧃"];

export interface WimmelBoard {
  cells: string[];
  target: string;
  targetIndexes: number[];
}

export function makeWimmelBoard(size = 90, targets = 6): WimmelBoard {
  const target = WIMMEL_TARGETS[Math.floor(Math.random() * WIMMEL_TARGETS.length)];
  const cells = Array.from(
    { length: size },
    () => WIMMEL_DECOYS[Math.floor(Math.random() * WIMMEL_DECOYS.length)],
  );
  const targetIndexes: number[] = [];
  while (targetIndexes.length < targets) {
    const index = Math.floor(Math.random() * size);
    if (!targetIndexes.includes(index)) {
      targetIndexes.push(index);
      cells[index] = target;
    }
  }
  return { cells, target, targetIndexes };
}

export function pickTrivia(count = 10): TriviaQuestion[] {
  return [...TRIVIA].sort(() => Math.random() - 0.5).slice(0, count);
}

export function pickWord(): string {
  return DRAW_WORDS[Math.floor(Math.random() * DRAW_WORDS.length)];
}

export function pickMinigame(): MinigameId {
  return MINIGAMES[Math.floor(Math.random() * MINIGAMES.length)].id;
}
