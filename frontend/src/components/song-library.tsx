"use client";

import { PlayIcon, PlusIcon, Trash2Icon } from "lucide-react";
import { useState } from "react";

import { ConfirmButton } from "@/components/confirm-button";
import { Loaded } from "@/components/feedback";
import { FormDialog, readForm, SubmitButton, TextField } from "@/components/form";
import { SoundBars } from "@/components/radio";
import { Button } from "@/components/ui/button";
import { Item, ItemContent, ItemDescription, ItemMedia, ItemTitle } from "@/components/ui/item";
import { api, useAction, useApi, useMe } from "@/lib/api";
import { radio, useRadio } from "@/lib/radio";
import type { Song } from "@/lib/types";

function SongForm({ onDone }: { onDone: () => void }) {
  const add = useAction((values: Record<string, string>) => api("/songs", "POST", values), {
    success: "The song was added.",
    onSuccess: onDone,
  });
  return (
    <form className="grid gap-5" onSubmit={(e) => add.mutate(readForm(e))}>
      <TextField
        label="YouTube or Spotify link"
        name="url"
        type="url"
        required
        placeholder="https://www.youtube.com/watch?v=…"
      />
      <TextField label="Title" name="title" required maxLength={200} />
      <div className="grid gap-5 sm:grid-cols-2">
        <TextField label="Singer" name="artist" maxLength={200} />
        <TextField label="Group" name="category" required maxLength={60} defaultValue="Shabad" />
      </div>
      <SubmitButton pending={add.isPending}>Add song</SubmitButton>
    </form>
  );
}

export function AddSongButton() {
  const { isAdmin } = useMe();
  if (!isAdmin) return null;
  return (
    <FormDialog
      label={
        <>
          <PlusIcon /> Add a song
        </>
      }
      title="Add a song"
    >
      {(close) => <SongForm onDone={close} />}
    </FormDialog>
  );
}

function SongRow({ song }: { song: Song }) {
  const { isAdmin } = useMe();
  const { on, playing, song: current } = useRadio();
  const chosen = on && current?.id === song.id;
  const remove = useAction(() => api(`/songs/${song.id}`, "DELETE"), {
    success: "The song was removed.",
  });
  return (
    <li className="bg-card ring-foreground/10 has-aria-pressed:ring-primary/50 flex items-center gap-1 rounded-xl pr-1 ring-1 transition-shadow hover:shadow-md">
      <Item
        className="min-w-0 flex-1 cursor-pointer flex-nowrap gap-3 text-left"
        render={
          <button
            type="button"
            aria-pressed={chosen || undefined}
            onClick={() => (chosen ? radio.mute() : radio.play(song))}
          />
        }
      >
        <ItemMedia className="bg-secondary text-primary group-aria-pressed/item:bg-primary group-aria-pressed/item:text-primary-foreground size-11 translate-y-0! self-center! rounded-full">
          {chosen ? (
            <SoundBars playing={playing} />
          ) : (
            <PlayIcon className="size-4 fill-current" aria-hidden="true" />
          )}
        </ItemMedia>
        <ItemContent className="min-w-0 gap-0">
          <ItemTitle className="text-base">{song.title}</ItemTitle>
          <ItemDescription>{song.artist || song.category}</ItemDescription>
        </ItemContent>
      </Item>
      {isAdmin && (
        <ConfirmButton
          size="icon"
          variant="ghost"
          aria-label={`Remove ${song.title}`}
          question={`Remove “${song.title}”?`}
          detail="It will no longer appear in the song list or on the radio."
          confirmLabel="Remove"
          onConfirm={() => remove.mutate()}
        >
          <Trash2Icon />
        </ConfirmButton>
      )}
    </li>
  );
}

const ALL = "All";

export function SongLibrary() {
  const songs = useApi<Song[]>("/songs");
  const [chosen, setChosen] = useState(ALL);
  return (
    <Loaded query={songs} empty="Shabads will be added here soon.">
      {(items) => {
        const groups = [ALL, ...new Set(items.map((song) => song.category))];
        // The chosen group disappears when its last song is removed.
        const group = groups.includes(chosen) ? chosen : ALL;
        return (
          <>
            <div role="group" aria-label="Kind of music" className="mb-5 flex flex-wrap gap-2">
              {groups.map((name) => (
                <Button
                  key={name}
                  variant={name === group ? "default" : "outline"}
                  className="rounded-full"
                  aria-pressed={name === group}
                  onClick={() => setChosen(name)}
                >
                  {name}
                </Button>
              ))}
            </div>
            <ul className="grid gap-3 md:grid-cols-2">
              {items
                .filter((song) => group === ALL || song.category === group)
                .map((song) => (
                  <SongRow key={song.id} song={song} />
                ))}
            </ul>
          </>
        );
      }}
    </Loaded>
  );
}
