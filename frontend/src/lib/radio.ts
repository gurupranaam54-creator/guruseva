import { useSyncExternalStore } from "react";

import { api } from "./api";
import type { Song } from "./types";

// Sangat Radio lives outside React so that it keeps playing from page to page.
// It is silent, and nothing is loaded from YouTube, until someone turns the sound on.

interface YouTubePlayer {
  loadVideoById(id: string): void;
  playVideo(): void;
  pauseVideo(): void;
  setVolume(volume: number): void;
  unMute(): void;
}

interface YouTubeApi {
  Player: new (element: HTMLElement, options: object) => YouTubePlayer;
}

declare global {
  interface Window {
    YT?: YouTubeApi;
    onYouTubeIframeAPIReady?: () => void;
  }
}

interface RadioState {
  on: boolean;
  /** Sound is really coming out, not just loading. */
  playing: boolean;
  song: Song | null;
  volume: number;
  note: string | null;
}

export const SCREEN_ID = "radio-screen";
const ENDED = 0;
const PLAYING = 1;
const PAUSED = 2;

const SILENT: RadioState = { on: false, playing: false, song: null, volume: 60, note: null };
let state = SILENT;
const listeners = new Set<() => void>();

function set(change: Partial<RadioState>) {
  state = { ...state, ...change };
  listeners.forEach((listener) => listener());
}

export function shuffled<T>(items: T[]): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

/** The song after this one, starting again at the end of the list. */
export function songAfter(songs: Song[], current: Song | null): Song | undefined {
  return songs[(songs.findIndex((song) => song.id === current?.id) + 1) % songs.length];
}

function loadYouTube(): Promise<YouTubeApi> {
  return new Promise((resolve, reject) => {
    if (window.YT?.Player) return resolve(window.YT);
    window.onYouTubeIframeAPIReady = () => resolve(window.YT!);
    const script = document.createElement("script");
    script.src = "https://www.youtube.com/iframe_api";
    script.onerror = () => {
      script.remove();
      reject(new Error("YouTube could not be reached. Please check your connection."));
    };
    document.head.append(script);
  });
}

async function createPlayer(): Promise<YouTubePlayer> {
  const { Player } = await loadYouTube();
  return new Promise((resolve) => {
    // YouTube replaces this element with its own, so it must not be one React made.
    const element = document.createElement("div");
    document.getElementById(SCREEN_ID)!.replaceChildren(element);
    const player = new Player(element, {
      width: "100%",
      height: "100%",
      host: "https://www.youtube-nocookie.com",
      playerVars: { playsinline: 1, rel: 0, origin: window.location.origin },
      events: {
        onReady: () => resolve(player),
        onStateChange: ({ data }: { data: number }) => {
          if (data === PLAYING) {
            failures = 0;
            set({ playing: true, note: null });
          }
          if (data === PAUSED) set({ playing: false });
          if (data === ENDED) void next();
        },
        // A video can be removed or blocked by its owner at any time.
        onError: () => void skipBroken(),
        onAutoplayBlocked: () => set({ note: "Press play on the video to begin." }),
      },
    });
  });
}

let player: Promise<YouTubePlayer> | null = null;
let queue: Song[] = [];
let failures = 0;

async function skipBroken() {
  failures += 1;
  if (failures < queue.length) return next();
  set({ playing: false, note: "These songs cannot be played right now." });
}

async function play(song: Song) {
  set({ on: true, playing: false, song, note: null });
  try {
    if (song.provider === "spotify") {
      // Spotify's own player starts in its place.
      (await player)?.pauseVideo();
      return;
    }
    player ??= createPlayer();
    const youtube = await player;
    // Someone may have muted it or chosen another song while it was loading.
    if (!state.on || state.song?.id !== song.id) return;
    youtube.unMute();
    youtube.setVolume(state.volume);
    youtube.loadVideoById(song.external_id);
  } catch (error) {
    player = null;
    set({ note: (error as Error).message });
  }
}

async function fillQueue() {
  if (queue.length === 0) {
    const songs = await api<Song[]>("/songs");
    queue = shuffled(songs.filter((song) => song.provider === "youtube"));
  }
}

async function next() {
  try {
    await fillQueue();
    if (!state.on) return;
    const song = songAfter(queue, state.song);
    if (song) await play(song);
    else set({ note: "Songs will be added here soon." });
  } catch (error) {
    set({ note: (error as Error).message });
  }
}

async function unmute() {
  if (state.on) return;
  set({ on: true, note: null });
  if (state.song?.provider === "youtube" && player) {
    const youtube = await player;
    if (state.on) youtube.playVideo();
    return;
  }
  await next();
}

function mute() {
  set({ on: false, playing: false });
  void player?.then((youtube) => {
    if (!state.on) youtube.pauseVideo();
  }, () => undefined);
}

function setVolume(volume: number) {
  set({ volume });
  void player?.then((youtube) => youtube.setVolume(volume), () => undefined);
}

export const radio = {
  play: (song: Song) => void play(song),
  next: () => void next(),
  unmute: () => void unmute(),
  mute,
  toggle: () => (state.on ? mute() : void unmute()),
  setVolume,
};

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

export const useRadio = () =>
  useSyncExternalStore(
    subscribe,
    () => state,
    () => SILENT,
  );
