import type { Behaviour, carousel } from "@osechi/core/authoring";
import { createEffect, createMemo, onCleanup, untrack } from "solid-js";
import { createAutoplayClock } from "#/src/internal-autoplay-clock.ts";
import {
  autoplayAfter,
  type AutoplaySignal,
  type AutoplayState,
} from "#/src/internal-autoplay-states.ts";
import type { AutoplayEvent, CarouselAutoplay } from "#/src/types.ts";

const reducedMotion = "(prefers-reduced-motion: reduce)";

const longestTimer = 2 ** 31 - 1;

export function autoplaySettings(autoplay: CarouselAutoplay, index: number) {
  const given = typeof autoplay === "object" ? autoplay : {};
  const delay = typeof given.delay === "function" ? given.delay(index) : given.delay;
  return {
    delay: delay !== undefined && delay >= 1 && delay <= longestTimer ? delay : 4000,
    starts: autoplay !== false && (given.playOnInit ?? true),
    stopOnInteraction: given.stopOnInteraction ?? true,
    stopOnFocusIn: given.stopOnFocusIn ?? true,
    stopOnLastSnap: given.stopOnLastSnap ?? false,
  };
}

type Given = {
  readonly behaviour: Pick<Behaviour<typeof carousel>, "api">;
  readonly rotates: () => boolean;
  readonly settings: () => ReturnType<typeof autoplaySettings>;
  readonly root: () => Element | undefined;
};

export type Autoplay = ReturnType<typeof createCarouselAutoplay>;

export function createCarouselAutoplay({ behaviour, rotates, settings, root }: Given) {
  const { api } = behaviour;
  const listeners = new Map<AutoplayEvent, Set<() => void>>();
  const tell = (event: AutoplayEvent) => {
    for (const listener of listeners.get(event) ?? []) listener();
  };
  const clock = createAutoplayClock(tell);
  let resumesAt: AutoplayState["resumesAt"] = "never";

  const ask = (playing: boolean) => {
    resumesAt = "never";
    api.setPlaying(playing);
  };
  const hear = (signal: AutoplaySignal) => {
    const after = autoplayAfter(signal, { playing: api.isPlaying(), resumesAt }, untrack(settings));
    if (after.playing !== api.isPlaying()) api.setPlaying(after.playing);
    resumesAt = after.resumesAt;
  };
  const reset = () => {
    if (!api.isPlaying()) return;
    const kept = resumesAt;
    api.setPlaying(false);
    api.setPlaying(true);
    resumesAt = kept;
    clock.restart();
  };

  createEffect(
    rotates,
    (on) => {
      ask(on && untrack(settings).starts && !matchMedia(reducedMotion).matches);
    },
    { defer: true },
  );
  createEffect(
    createMemo(() => settings().delay),
    reset,
    { defer: true },
  );

  let released: AbortController | undefined;
  onCleanup(() => released?.abort());

  return {
    play: () => {
      if (untrack(rotates)) ask(true);
    },
    stop: () => ask(false),
    reset,
    timeUntilNext: clock.timeUntilNext,
    on: (event: AutoplayEvent, listener: () => void) => {
      const heard = listeners.get(event) ?? new Set();
      listeners.set(event, heard.add(listener));
      return () => heard.delete(listener);
    },
    follow: () => {
      clock.follow({
        playing: api.isPlaying(),
        waits: root()?.hasAttribute("data-paused") ?? false,
        index: api.getPage() - 1,
        delay: untrack(settings).delay,
      });
    },
    shows: (index: number) => {
      if (untrack(settings).stopOnLastSnap && index === (api.getPageCount() ?? 0) - 1) ask(false);
      queueMicrotask(() => tell("autoplay:select"));
    },
    onPlayingChange: (playing: boolean, change: { reason: string; cancel: () => void }) => {
      const isAsked = change.reason === "imperative" || change.reason === "toggle-press";
      const isMoved = change.reason === "swipe" || change.reason === "scroll";
      if (!playing && !isAsked && !(isMoved && untrack(settings).stopOnInteraction)) {
        change.cancel();
      } else {
        resumesAt = "never";
      }
    },
    onPointerDown: (event: PointerEvent) => {
      if (event.button !== 0) return;
      released?.abort();
      const { signal } = (released = new AbortController());
      hear("press");
      const release = () => {
        released?.abort();
        hear("release");
      };
      document.addEventListener("pointerup", release, { signal });
      document.addEventListener("pointercancel", release, { signal });
    },
    onFocusIn: ({ target }: FocusEvent) => {
      if (target instanceof Element && target.matches(":focus-visible")) hear("focus");
    },
    onFocusOut: ({ currentTarget, relatedTarget }: FocusEvent) => {
      const isInside = relatedTarget instanceof Node && currentTarget instanceof Node;
      if (!isInside || !currentTarget.contains(relatedTarget)) hear("blur");
    },
  };
}
