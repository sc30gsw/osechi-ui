import type * as Library from "#/src/index.ts";
import {
  byTestId,
  type FontFamilySection,
  inside,
  library,
  type Read,
  theToken,
} from "#/tests/font-family.ts";
import type { ComponentName } from "#/tests/fixtures.ts";

const { Tour } = library;

const reads = {
  Tour: [
    ["root", theToken, byTestId("Tour")],
    ["title", theToken, inside("Tour", "h3")],
    ["buttons", theToken, inside("Tour", "button")],
  ],
  TourBeacon: [["root", theToken, byTestId("Tour.Beacon")]],
  TourBody: [["root", theToken, byTestId("Tour.Body")]],
  TourCloseButton: [["root", theToken, byTestId("Tour.CloseButton")]],
  TourNavigation: [["root", theToken, byTestId("Tour.Navigation")]],
  TourOverlay: [["root", theToken, byTestId("Tour.Overlay")]],
  TourRoot: [["root", theToken, byTestId("Tour.Root")]],
  TourTitle: [["root", theToken, byTestId("Tour.Title")]],
  TourTooltip: [["root", theToken, byTestId("Tour.Tooltip")]],
} satisfies {
  readonly [Name in keyof typeof Library as Name extends ComponentName ? Name : never]?: Read[];
};

export const tourFontFamily: FontFamilySection = {
  markup: () => (
    <>
      <Tour active data-testid="Tour" withinPortal={false}>
        <Tour.Step title="Save">Keeps your work.</Tour.Step>
      </Tour>
      <Tour.Root active data-testid="Tour.Root" stepsCount={2} withinPortal={false}>
        <Tour.Overlay data-testid="Tour.Overlay" />
        <Tour.Tooltip data-testid="Tour.Tooltip" mounted>
          <Tour.CloseButton data-testid="Tour.CloseButton" />
          <Tour.Title data-testid="Tour.Title">Save</Tour.Title>
          <Tour.Body data-testid="Tour.Body">Keeps your work.</Tour.Body>
          <Tour.Navigation data-testid="Tour.Navigation" />
        </Tour.Tooltip>
        <Tour.Beacon data-testid="Tour.Beacon" target="body" />
      </Tour.Root>
    </>
  ),
  reads,
};

type Own = typeof reads;

declare module "#/tests/font-family.ts" {
  interface FontFamilyReads extends Own {}
}
