import type * as Library from "#/packages/core/src/index.ts";

const shared = {
  active: "false",
  closeOnEscape: "true",
  closeOnOverlayClick: "false",
  defaultStep: "0",
  spotlightPadding: "8",
  spotlightRadius: "4",
  withCloseButton: "true",
  withKeyboardNavigation: "true",
  withOverlay: "true",
  withOverlayInteraction: "false",
  withinPortal: "true",
};

export const tourDefaults = {
  Tour: {
    ...shared,
    maxWidth: "360",
    mode: '"guided"',
    stepTransitionDuration: "300",
    withScrollIntoView: "true",
  },
  TourCloseButton: { variant: '"transparent"' },
  TourRoot: shared,
  TourTooltip: { mounted: "false", position: '"bottom"' },
} satisfies { readonly [Name in keyof typeof Library]?: Readonly<Record<string, string>> };
