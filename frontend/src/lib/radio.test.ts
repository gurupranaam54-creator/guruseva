import { expect, test } from "vitest";

import { shuffled, songAfter } from "./radio";
import type { Song } from "./types";

const songs = ["a", "b", "c"].map((id) => ({ id }) as Song);

test("the radio moves through the list and starts again at the end", () => {
  expect(songAfter(songs, null)?.id).toBe("a");
  expect(songAfter(songs, songs[0])?.id).toBe("b");
  expect(songAfter(songs, songs[2])?.id).toBe("a");
  expect(songAfter([], null)).toBeUndefined();
});

test("shuffling keeps every song once", () => {
  expect(shuffled(songs).map((song) => song.id).sort()).toEqual(["a", "b", "c"]);
});
