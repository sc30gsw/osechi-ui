import type { JSX } from "@solidjs/web";
import { createSignal, flush, For } from "solid-js";
import { afterEach, beforeEach, expect } from "vite-plus/test";
import type { TourProps, TourStepProps } from "#/src/index.ts";
import { library, type Log, shown } from "#/tests/popover-pages.tsx";
import {
  openSolidDiagnosticsGate,
  type SolidDiagnosticsGate,
} from "../../../tests/support/solid-diagnostics.ts";

const { DirectionProvider, Tour } = library;

export function refusesDiagnostics(): void {
  let gate: SolidDiagnosticsGate;
  beforeEach(() => {
    gate = openSolidDiagnosticsGate({ exclusive: true });
  });
  afterEach(() => {
    for (const node of document.querySelectorAll("[data-osechi-shared-portal-node]")) node.remove();
    window.scrollTo(0, 0);
    expect(gate.finishDescribed()).toEqual([]);
  });
}

export const focusIsOn = (element: () => Element | null | undefined) =>
  expect.poll(() => document.activeElement === element()).toBe(true);

export const boxOf = (element: Element) => element.getBoundingClientRect();

export const middleOf = (element: Element): [number, number] => {
  const { left, top, width, height } = boxOf(element);
  return [left + width / 2, top + height / 2];
};

export type At = {
  readonly left: number;
  readonly top: number;
  readonly width?: number;
  readonly height?: number;
};

export const places: readonly At[] = [
  { left: 40, top: 60 },
  { left: 200, top: 60 },
  { left: 40, top: 200 },
];

type Page = {
  readonly tour?: Partial<TourProps>;
  readonly steps?: readonly TourStepProps[];
  readonly targets?: readonly At[];
  readonly dir?: "ltr" | "rtl";
  readonly keepsActive?: boolean;
  readonly log?: Log;
  readonly beside?: () => JSX.Element;
};

export const threeSteps: readonly TourStepProps[] = [1, 2, 3].map((number) => ({
  target: `#target-${number}`,
  title: `Title ${number}`,
  children: `Body ${number}`,
}));

const still: Partial<TourProps> = { transitionProps: { duration: 0 }, stepTransitionDuration: 0 };

export function tourPage({
  tour = {},
  steps = threeSteps,
  targets = places,
  dir = "ltr",
  keepsActive = false,
  log,
  beside,
}: Page = {}) {
  const [active, setActive] = createSignal(false);
  const [given, setGiven] = createSignal(tour);
  const [listed, setListed] = createSignal(steps);
  const [placed, setPlaced] = createSignal(targets);
  const page = shown(() => (
    <DirectionProvider initialDirection={dir} detectDirection={false}>
      <button data-testid="opener" onClick={() => setActive(true)} type="button">
        Start
      </button>
      <For each={placed()}>
        {(at, index) => (
          <button
            id={`target-${index() + 1}`}
            style={{
              position: "absolute",
              left: `${at.left}px`,
              top: `${at.top}px`,
              width: `${at.width ?? 100}px`,
              height: `${at.height ?? 40}px`,
            }}
            type="button"
          >
            Target {index() + 1}
          </button>
        )}
      </For>
      {beside?.()}
      <Tour
        {...still}
        data-testid="tour"
        onClose={() => {
          log?.said.push("ended");
          if (!keepsActive) setActive(false);
        }}
        onStepChange={(step) => log?.said.push(`change${step}`)}
        onStepClose={(step) => log?.said.push(`close${step}`)}
        onStepOpen={(step) => log?.said.push(`open${step}`)}
        {...given()}
        active={active()}
      >
        <For each={listed()}>{(step) => <Tour.Step {...step} />}</For>
      </Tour>
    </DirectionProvider>
  ));
  const part = (name: string) => document.querySelector<HTMLElement>(`.osechi-Tour-${name}`);
  const partOf = (name: string) => {
    const found = part(name);
    if (found === null) throw new Error(`the page has no ${name}.`);
    return found;
  };
  const target = (number: number) => {
    const found = document.getElementById(`target-${number}`);
    if (found === null) throw new Error(`the page has no target ${number}.`);
    return found;
  };
  const buttonOf = (text: string) =>
    [...document.querySelectorAll<HTMLElement>(".osechi-Tour-navigationButton")].find(
      (each) => each.textContent === text,
    );
  const change = (run: () => void) => {
    run();
    flush();
  };
  return {
    ...page,
    part,
    partOf,
    target,
    buttonOf,
    beacons: () => [...document.querySelectorAll<HTMLElement>(".osechi-Tour-beacon")],
    press: (text: string) => {
      const button = buttonOf(text);
      if (button === undefined) throw new Error(`the tour has no button ${text}.`);
      button.click();
      flush();
    },
    start: () => change(() => setActive(true)),
    stop: () => change(() => setActive(false)),
    isActive: active,
    setTour: (next: Partial<TourProps>) => change(() => setGiven((held) => ({ ...held, ...next }))),
    setSteps: (next: readonly TourStepProps[]) => change(() => setListed(next)),
    setTargets: (next: readonly At[]) => change(() => setPlaced(next)),
    [Symbol.dispose]: page[Symbol.dispose],
  };
}
