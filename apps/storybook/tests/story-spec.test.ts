import { join } from "node:path";
import type { StoryIndexEntry } from "storybook/internal/types";
import { beforeAll, expect, inject, test } from "vite-plus/test";
import type { Option } from "../../../scripts/component-props.ts";
import { repositoryRoot, storiesOfTheSharedProps } from "../../../scripts/repository.ts";
import { type RecordedStory, recordedStories } from "#/story-records-command.ts";
import {
  openSpecProgram,
  type SpecComponent,
  type SpecProp,
} from "../../../scripts/component-spec.ts";
import {
  everyStoryIsPlayed,
  isPlayed,
  isReached,
} from "../../../tests/support/reached-components.ts";
import { storyFileOf, storyIndex } from "#/tests/support/stories.ts";

type Holder = { readonly kind: "component"; readonly name: string } | { readonly kind: "shared" };
type Held = { readonly holder: Holder; readonly prop: SpecProp };
type Received = {
  readonly storyFile: string | undefined;
  readonly component: string;
  readonly prop: string;
  readonly value: unknown;
};
type ReceivedBySlot = ReadonlyMap<string, readonly Received[]>;

const indexTimeout = 120_000;
const playFunctionTag = "play-fn";
let components: SpecComponent[] = [];
let stories: StoryIndexEntry[] = [];
let playedStories: StoryIndexEntry[] = [];
let records: RecordedStory[] = [];
let received: ReceivedBySlot = new Map();
let played: ReceivedBySlot = new Map();

beforeAll(async () => {
  const directory = inject("storyRecords");
  if (directory === undefined) {
    throw new Error(
      "No directory for the stories' records was provided. The story spec project's global setup, apps/storybook/story-records-command.ts, provides it; list it in that project's globalSetup.",
    );
  }
  stories = await storyIndex();
  playedStories = stories.filter((story) => isPlayed(storyFileOf(story)));
  const fileOfStory = new Map(playedStories.map((story) => [story.id, storyFileOf(story)]));
  records = recordedStories(directory).filter(({ storyId }) => fileOfStory.has(storyId));
  received = bySlot(
    records.flatMap(({ storyId, mounts }) =>
      mounts.flatMap(({ component, given, values }) =>
        given.flatMap((prop) =>
          (values[prop] ?? [undefined]).map((value) => ({
            storyFile: fileOfStory.get(storyId),
            component,
            prop,
            value,
          })),
        ),
      ),
    ),
  );
  played = bySlot(
    records.flatMap(({ storyId, mounts }) =>
      mounts.flatMap((mount) =>
        mount.played.map(({ prop, value }) => ({
          storyFile: fileOfStory.get(storyId),
          component: mount.component,
          prop,
          value,
        })),
      ),
    ),
  );
  const opened = openSpecProgram();
  components = opened.components;
  opened.program.dispose();
}, indexTimeout);

function slotOf(storyFile: string | undefined, prop: string): string {
  return `${storyFile} ${prop}`;
}

function bySlot(all: readonly Received[]): ReceivedBySlot {
  return Map.groupBy(all, ({ storyFile, prop }) => slotOf(storyFile, prop));
}

function everyHeld(keep: (prop: SpecProp) => boolean): Held[] {
  const shared = new Set<string>();
  return components.flatMap((component) =>
    component.props.filter(keep).flatMap((prop): Held[] => {
      if (!prop.common) return [{ holder: { kind: "component", name: component.name }, prop }];
      if (shared.has(prop.name)) return [];
      shared.add(prop.name);
      return [{ holder: { kind: "shared" }, prop }];
    }),
  );
}

function held(keep: (prop: SpecProp) => boolean): Held[] {
  return everyHeld(keep).filter(({ holder }) =>
    holder.kind === "shared"
      ? isPlayed(storiesOfTheSharedProps)
      : everyStoryIsPlayed || isReached(holder.name),
  );
}

function storyFileThatShows(holder: Holder): string {
  return holder.kind === "shared"
    ? storiesOfTheSharedProps
    : `apps/storybook/src/${holder.name}.stories.tsx`;
}

function receivedBy({ holder, prop }: Held, among: ReceivedBySlot = received): readonly Received[] {
  const inItsStories = among.get(slotOf(storyFileThatShows(holder), prop.name)) ?? [];
  return holder.kind === "shared"
    ? inItsStories
    : inItsStories.filter(({ component }) => component === holder.name);
}

function named({ holder, prop }: Held): string {
  return holder.kind === "component"
    ? `${holder.name}'s prop ${prop.name}`
    : `the shared prop ${prop.name}`;
}

function where({ holder }: Held): string {
  return `a story of ${storyFileThatShows(holder)}`;
}

test("every indexed story ran in the stories projects of this run and sent a record of the library components it mounted", () => {
  const unrecorded = playedStories
    .filter(({ id }) => !records.some(({ storyId }) => storyId === id))
    .map(
      ({ id }) =>
        `${id}: no record of this story reached this run. Run vp test without --project, so the stories projects run before the story spec.`,
    );

  expect(stories.length).toBeGreaterThan(0);
  expect(unrecorded).toEqual([]);
});

test("every indexed story ran again in Chromium, in the light scheme, with each value of a behaviour prop it gives substituted, unless an earlier story of its file played that value", () => {
  const unsubstituted = playedStories
    .filter(({ id }) => !records.some(({ storyId, substituted }) => storyId === id && substituted))
    .map(
      ({ id }) =>
        `${id}: no record of this story from Chromium, where each value it gives a behaviour prop, and no earlier story of its file played, is substituted and the story run again, reached this run, so none of its behaviour is known to be played. Run vp test without --project, with Chromium installed, or with a --project filter that keeps the light stories project in Chromium.`,
    );

  expect(unsubstituted).toEqual([]);
});

function playOf(story: unknown): unknown {
  if (typeof story !== "object" || story === null) return undefined;
  return Reflect.get(story, "play");
}

test("every indexed story whose module gives it a play function carries the play-fn tag in Storybook's index", async () => {
  const modules = new Map<string, Record<string, unknown>>();
  const withPlay: StoryIndexEntry[] = [];
  for (const story of stories) {
    const file = storyFileOf(story);
    let module = modules.get(file);
    if (module === undefined) {
      module = (await import(join(repositoryRoot, file))) as Record<string, unknown>;
      modules.set(file, module);
    }
    const exported = story.exportName === undefined ? undefined : module[story.exportName];
    if (typeof playOf(exported) === "function" || typeof playOf(module.default) === "function") {
      withPlay.push(story);
    }
  }
  const untagged = withPlay
    .filter(({ tags = [] }) => !tags.includes(playFunctionTag))
    .map(
      ({ id }) =>
        `${id}: its play function runs, but Storybook's index gives it no ${playFunctionTag} tag, because the index reads play only from the object literal a story file exports. Export the story as an object literal that names play.`,
    );

  expect(withPlay.length).toBeGreaterThan(0);
  expect(untagged, untagged.join("\n")).toEqual([]);
});

test("every prop with behaviour has another value to substitute for it, which its type gives", () => {
  const unplayable = everyHeld(({ behaviour }) => behaviour)
    .filter(({ prop }) => prop.substitute === undefined)
    .map(
      (entry) =>
        `${named(entry)} is not playable: its type, ${entry.prop.type}, gives no other value to substitute for it. A closed union gives another of its literals, a callback or an object of callbacks a no-op of its type, which returns the first literal of a union of literals, 0 for a number, no text for a string, an empty list or record, no keys for an object whose keys are all optional, or a promise of these, a type that takes null gives null; give it such a type.`,
    );

  expect(unplayable).toEqual([]);
});

test("every own prop of every component was received by that component, mounted in the canvas of an indexed story of its own file, and every prop the element components share by some component of CommonProps.stories.tsx", () => {
  const unused = held(() => true)
    .filter((entry) => receivedBy(entry).length === 0)
    .map(
      (entry) =>
        `No story of its own file mounted a component that received ${named(entry)}. Give it in ${where(entry)}.`,
    );

  expect(unused, unused.join("\n")).toEqual([]);
});

test(
  "every value of every prop whose type is a closed union of literals was received by a component mounted in its story's canvas, and every value of one with behaviour played: its story's play function passed as written and failed with another value substituted for it",
  { tags: ["rule:stories-component-specification"] },
  () => {
    const missing = held(({ values }) => values !== undefined).flatMap((entry) => {
      const seen = new Set(
        receivedBy(entry, entry.prop.behaviour ? played : received).map(({ value }) => value),
      );
      const unseen = (entry.prop.values ?? []).filter((value: Option) => !seen.has(value));
      return unseen.length === 0
        ? []
        : [
            entry.prop.behaviour
              ? `No story's play function failed when ${named(entry)} as ${unseen.join(", ")}, received by a component mounted in its canvas, was substituted with another value, while it passed as written. Give it as each in ${where(entry)} whose play function checks what that value does, so another value fails it; give the default value as an arg in the story whose play checks it.`
              : `No story of its own file mounted a component that received ${named(entry)} as ${unseen.join(", ")}. Export everyValueOf(meta, "${entry.prop.name}") from "#/every-value.tsx" in ${where(entry)}.`,
          ];
    });

    expect(missing, missing.join("\n")).toEqual([]);
  },
);

test("every prop with behaviour, which its type tells, played: a component in its story's canvas received it, and the story's play function passed as written and failed with another value substituted for it", () => {
  const behaviour = held(({ behaviour }) => behaviour);
  const unplayed = behaviour
    .filter((entry) => receivedBy(entry, played).length === 0)
    .map(
      (entry) =>
        `No story's play function failed when ${named(entry)}, received by a component mounted in its canvas, was substituted with another value, while it passed as written. Give it in ${where(entry)} whose play function checks what it does, so another value fails it; give the default value as an arg in the story whose play checks it.`,
    );

  expect(everyHeld(({ behaviour }) => behaviour).length).toBeGreaterThan(0);
  expect(unplayed, unplayed.join("\n")).toEqual([]);
});
