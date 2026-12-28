import { type Behaviour, type carousel, createFocusLeave } from "@osechi/core/authoring";
import { createEffect, createMemo, onCleanup, untrack } from "solid-js";
import { createAutoplayClock } from "#/src/internal-autoplay-clock.ts";
import {
  autoplayAfter,
  type AutoplaySignal,
  type AutoplayState,
} from "#/src/internal-autoplay-states.ts";
import { isElement } from "#/src/internal-element.ts";
import type { AutoplayEvent, CarouselAutoplay } from "#/src/types.ts";

const reducedMotion = "(prefers-reduced-motion: reduce)";

const longestTimer = 2 ** 31 - 1;

const optionsIn = (autoplay: CarouselAutoplay) => (typeof autoplay === "object" ? autoplay : {});

export function autoplaySettings(autoplay: CarouselAutoplay, index: number) {
  const given = optionsIn(autoplay);
  const delay = typeof given.delay === "function" ? given.delay(index) : given.delay;
  return {
    delay: delay !== undefined && delay >= 1 && delay <= longestTimer ? delay : 4000,
    starts: autoplay !== false && (given.playOnInit ?? true),
    stopOnInteraction: given.stopOnInteraction ?? true,
    stopOnFocusIn: given.stopOnFocusIn ?? true,
    stopOnLastSnap: given.stopOnLastSnap ?? false,
    jump: given.jump ?? false,
  };
}

type Given = {
  readonly behaviour: Pick<Behaviour<typeof carousel>, "api">;
  readonly rotates: () => boolean;
  readonly settings: () => ReturnType<typeof autoplaySettings>;
  readonly root: () => Element | undefined;
};

export type Autoplay = ReturnType<typeof createCarouselAutoplay>;

export function createCarouselAutoplay(given: Given) {
  const listeners = new Map<AutoplayEvent, Set<() => void>>();
  const tell = (event: AutoplayEvent) => {
    for (const listener of listeners.get(event) ?? []) listener();
  };
  const clock = createAutoplayClock(tell);
  let held: Omit<AutoplayState, "playing"> = { resumes: false, pressed: false, focused: false };

  const ask = (playing: boolean) => {
    held = { ...held, resumes: false };
    given.behaviour.api.setPlaying(playing);
  };
  const hear = (signal: AutoplaySignal) => {
    const before = { ...held, playing: given.behaviour.api.isPlaying() };
    const { playing, ...after } = autoplayAfter(signal, before, untrack(given.settings));
    if (playing !== before.playing) given.behaviour.api.setPlaying(playing);
    held = after;
  };
  const reset = () => {
    if (!given.behaviour.api.isPlaying()) return;
    given.behaviour.api.setPlaying(false);
    given.behaviour.api.setPlaying(true);
    clock.restart();
  };

  createEffect(
    given.rotates,
    (on) => {
      ask(on && untrack(given.settings).starts && !matchMedia(reducedMotion).matches);
    },
    { defer: true },
  );
  createEffect(
    createMemo(() => given.settings().delay),
    reset,
    { defer: true },
  );

  const pressed = new Set<number>();
  let released: AbortController | undefined;
  onCleanup(() => {
    released?.abort();
    clock.stop();
  });
  const focusRef = createFocusLeave(() => hear("blur"));

  return {
    play: () => {
      if (untrack(given.rotates)) ask(true);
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
        playing: given.behaviour.api.isPlaying(),
        waits:
          given.behaviour.api.getPageCount() === 1 ||
          (given.root()?.hasAttribute("data-paused") ?? false),
        index: given.behaviour.api.getPage() - 1,
        delay: untrack(given.settings).delay,
      });
    },
    shows: (index: number) => {
      if (
        untrack(given.settings).stopOnLastSnap &&
        index === (given.behaviour.api.getPageCount() ?? 0) - 1
      )
        ask(false);
      queueMicrotask(() => tell("autoplay:select"));
    },
    onPlayingChange: (playing: boolean, change: { reason: string; cancel: () => void }) => {
      const isAsked = change.reason === "imperative" || change.reason === "toggle-press";
      if (!isAsked) change.cancel();
      else held = { ...held, resumes: false };
    },
    onPointerDown: ({ button, pointerId }: PointerEvent) => {
      if (button !== 0) return;
      hear("press");
      if (pressed.add(pointerId).size > 1) return;
      const { signal } = (released = new AbortController());
      const release = (event: PointerEvent) => {
        if (!pressed.delete(event.pointerId) || pressed.size > 0) return;
        released?.abort();
        hear("release");
      };
      document.addEventListener("pointerup", release, { capture: true, signal });
      document.addEventListener("pointercancel", release, { capture: true, signal });
    },
    onFocusIn: ({ target }: FocusEvent) => {
      if (isElement(target) && target.matches(":focus-visible")) hear("focus");
    },
    focusRef,
  };
}
