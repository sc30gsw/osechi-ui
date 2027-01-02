import { expect, test } from "vite-plus/test";
import {
  type ButtonInteraction,
  type ButtonLoadingPhase,
  decideButtonClick,
  nextLoadingPhase,
} from "#/src/button-states.ts";

const cases: [state: ButtonInteraction, callsHandler: boolean][] = [
  [{ disabled: true, dataDisabled: false, loading: false }, false],
  [{ disabled: false, dataDisabled: false, loading: true }, false],
  [{ disabled: false, dataDisabled: true, loading: false }, true],
  [{ disabled: false, dataDisabled: false, loading: false }, true],
];

test.each(cases)(
  "decideButtonClick answers only whether the click calls the handler: %j is %s",
  (state, callsHandler) => {
    expect(decideButtonClick(state)).toEqual({ callsHandler });
  },
);

const phases: [
  phase: ButtonLoadingPhase,
  next: Record<"loads" | "loadsAtItsEnd" | "stops" | "stopsAtItsEnd", ButtonLoadingPhase>,
][] = [
  ["idle", { loads: "entering", loadsAtItsEnd: "entering", stops: "idle", stopsAtItsEnd: "idle" }],
  [
    "entering",
    { loads: "entering", loadsAtItsEnd: "loading", stops: "leaving", stopsAtItsEnd: "leaving" },
  ],
  [
    "loading",
    { loads: "loading", loadsAtItsEnd: "loading", stops: "leaving", stopsAtItsEnd: "leaving" },
  ],
  [
    "leaving",
    { loads: "entering", loadsAtItsEnd: "entering", stops: "leaving", stopsAtItsEnd: "idle" },
  ],
];

test.each(phases)("from %s the loader goes on with the loading that is asked", (phase, next) => {
  expect({
    loads: nextLoadingPhase(phase, true, false),
    loadsAtItsEnd: nextLoadingPhase(phase, true, true),
    stops: nextLoadingPhase(phase, false, false),
    stopsAtItsEnd: nextLoadingPhase(phase, false, true),
  }).toEqual(next);
});
