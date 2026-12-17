export type LocatorRatchetEntry = {
  pageReads: number;
  nonExactNames: number;
  reason: string;
  expires: string;
};

const phaseFiveSweep = {
  reason: "Existing playground e2e test written before the section-scope and exact-name ratchet.",
  expires: "2027-06-30",
} as const;

export const playgroundLocatorRatchetBaselines: Readonly<Record<string, LocatorRatchetEntry>> = {
  "apps/playground/tests/accordion.e2e.ts": { pageReads: 3, nonExactNames: 3, ...phaseFiveSweep },
  "apps/playground/tests/accordion.model.e2e.ts": {
    pageReads: 3,
    nonExactNames: 0,
    ...phaseFiveSweep,
  },
  "apps/playground/tests/behaviour-seam.e2e.ts": {
    pageReads: 13,
    nonExactNames: 12,
    ...phaseFiveSweep,
  },
  "apps/playground/tests/button-states.e2e.ts": {
    pageReads: 7,
    nonExactNames: 1,
    ...phaseFiveSweep,
  },
  "apps/playground/tests/button.e2e.ts": { pageReads: 5, nonExactNames: 0, ...phaseFiveSweep },
  "apps/playground/tests/buttons-and-loader.e2e.ts": {
    pageReads: 8,
    nonExactNames: 0,
    ...phaseFiveSweep,
  },
  "apps/playground/tests/close-button.e2e.ts": {
    pageReads: 4,
    nonExactNames: 0,
    ...phaseFiveSweep,
  },
  "apps/playground/tests/collapse.e2e.ts": { pageReads: 8, nonExactNames: 3, ...phaseFiveSweep },
  "apps/playground/tests/color-scheme-manager.e2e.ts": {
    pageReads: 3,
    nonExactNames: 7,
    ...phaseFiveSweep,
  },
  "apps/playground/tests/color-scheme.e2e.ts": {
    pageReads: 9,
    nonExactNames: 12,
    ...phaseFiveSweep,
  },
  "apps/playground/tests/colour-functions.e2e.ts": {
    pageReads: 1,
    nonExactNames: 2,
    ...phaseFiveSweep,
  },
  "apps/playground/tests/consumer.e2e.ts": { pageReads: 3, nonExactNames: 0, ...phaseFiveSweep },
  "apps/playground/tests/css-variables-resolver.e2e.ts": {
    pageReads: 1,
    nonExactNames: 7,
    ...phaseFiveSweep,
  },
  "apps/playground/tests/direction.e2e.ts": { pageReads: 6, nonExactNames: 0, ...phaseFiveSweep },
  "apps/playground/tests/env.e2e.ts": { pageReads: 2, nonExactNames: 7, ...phaseFiveSweep },
  "apps/playground/tests/font-family.e2e.ts": {
    pageReads: 2,
    nonExactNames: 0,
    ...phaseFiveSweep,
  },
  "apps/playground/tests/input.e2e.ts": { pageReads: 12, nonExactNames: 6, ...phaseFiveSweep },
  "apps/playground/tests/modal-parts.e2e.ts": {
    pageReads: 7,
    nonExactNames: 3,
    ...phaseFiveSweep,
  },
  "apps/playground/tests/modal-protocol.e2e.ts": {
    pageReads: 3,
    nonExactNames: 4,
    ...phaseFiveSweep,
  },
  "apps/playground/tests/modal-stack.e2e.ts": {
    pageReads: 9,
    nonExactNames: 7,
    ...phaseFiveSweep,
  },
  "apps/playground/tests/modal-stack.model.e2e.ts": {
    pageReads: 3,
    nonExactNames: 1,
    ...phaseFiveSweep,
  },
  "apps/playground/tests/modal.e2e.ts": { pageReads: 44, nonExactNames: 13, ...phaseFiveSweep },
  "apps/playground/tests/overlay.e2e.ts": { pageReads: 1, nonExactNames: 1, ...phaseFiveSweep },
  "apps/playground/tests/portal.e2e.ts": { pageReads: 19, nonExactNames: 3, ...phaseFiveSweep },
  "apps/playground/tests/primitives-hydration.e2e.ts": {
    pageReads: 10,
    nonExactNames: 3,
    ...phaseFiveSweep,
  },
  "apps/playground/tests/size-radius-motion.e2e.ts": {
    pageReads: 4,
    nonExactNames: 0,
    ...phaseFiveSweep,
  },
  "apps/playground/tests/style-nonce.e2e.ts": {
    pageReads: 1,
    nonExactNames: 0,
    ...phaseFiveSweep,
  },
  "apps/playground/tests/tabs-looks.e2e.ts": {
    pageReads: 3,
    nonExactNames: 1,
    ...phaseFiveSweep,
  },
  "apps/playground/tests/tabs-protocol.e2e.ts": {
    pageReads: 1,
    nonExactNames: 1,
    ...phaseFiveSweep,
  },
  "apps/playground/tests/tabs.e2e.ts": { pageReads: 9, nonExactNames: 8, ...phaseFiveSweep },
  "apps/playground/tests/tabs.model.e2e.ts": {
    pageReads: 3,
    nonExactNames: 3,
    ...phaseFiveSweep,
  },
  "apps/playground/tests/targets.e2e.ts": { pageReads: 4, nonExactNames: 0, ...phaseFiveSweep },
  "apps/playground/tests/theme-colours.e2e.ts": {
    pageReads: 1,
    nonExactNames: 4,
    ...phaseFiveSweep,
  },
  "apps/playground/tests/transition-stop.e2e.ts": {
    pageReads: 1,
    nonExactNames: 8,
    ...phaseFiveSweep,
  },
  "apps/playground/tests/transition-stop.model.e2e.ts": {
    pageReads: 3,
    nonExactNames: 8,
    ...phaseFiveSweep,
  },
};
