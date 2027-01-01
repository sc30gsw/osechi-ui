import { expect } from "vite-plus/test";
import { unbuilt } from "#/spec/fixtures.ts";
import type { ComponentName, ContractId, Fixture, Props, Reference } from "#/spec/format.ts";
import { expectStyleProps, layoutStatuses, stylePropCases } from "#/spec/shared.ts";
import { type MemberEntry, memberSuite, onMember, outsideItsRoot } from "#/spec/system-props.ts";
import { tourReference } from "#/spec/tour-reference.ts";

type Member = Exclude<Extract<ComponentName, `Tour${string}`>, "Tour" | "TourRoot">;

const membersAsWritten: readonly Member[] = [
  "TourOverlay",
  "TourTooltip",
  "TourCloseButton",
  "TourTitle",
  "TourBody",
  "TourNavigation",
  "TourBeacon",
];

const still = { transitionProps: { duration: 0 } } as const;

export const inTheWindow = { top: 40, left: 60, width: 80, height: 30 } as const;

export function tourOfParts(
  given: { readonly [Name in Member | "TourRoot"]?: Props } = {},
): Fixture {
  return unbuilt(
    "TourRoot",
    { active: true, stepsCount: 3, withinPortal: false, ...still, ...given.TourRoot },
    [
      unbuilt("TourOverlay", { targetRect: inTheWindow, ...given.TourOverlay }),
      unbuilt("TourTooltip", { mounted: true, ...given.TourTooltip }, [
        unbuilt("TourCloseButton", given.TourCloseButton ?? {}),
        unbuilt("TourTitle", given.TourTitle ?? {}, "Save"),
        unbuilt("TourBody", given.TourBody ?? {}, "Keeps your work."),
        unbuilt("TourNavigation", given.TourNavigation ?? {}),
      ]),
      unbuilt("TourBeacon", { target: "body", ...given.TourBeacon }),
    ],
  );
}

const statuses = {
  ...layoutStatuses,
  "static classes": "holds",
  renderRoot: undefined,
} as const;

const stylePosition = "style-props.position";

type StyleProp = (typeof stylePropCases)[number];

const positionProps = (...names: readonly string[]) =>
  stylePropCases.filter(([prop]) => names.includes(prop));

const inTheTopLayer: readonly StyleProp[] = [
  ["pos", "absolute", ["position"], "absolute"],
  ...positionProps("top", "left", "bottom", "right", "inset", "display", "flex"),
];

const placedByTheTour = positionProps("display", "flex");

function positionEntry(
  id: ContractId,
  name: ComponentName,
  shown: Fixture,
  props: readonly StyleProp[],
): MemberEntry {
  return {
    id,
    says: `${name}: the style props ${props.map(([prop]) => prop).join(", ")} each change their properties on the root, which take back their values when the prop is taken away`,
    about: "every part",
    fixture: shown,
    assert: (rendered) => expectStyleProps(rendered, props),
    status: "holds",
  };
}

export const tourPosition = (shown: Fixture): MemberEntry =>
  positionEntry(`Tour.${stylePosition}`, "Tour", shown, inTheTopLayer);

const partStatuses = { ...statuses, vars: undefined, "static varsResolver": undefined } as const;

const aPart = {
  props: [],
  variables: [],
  exports: [],
  polymorphic: false,
} as const satisfies Omit<Reference, "parts">;

const idOf = (part: string, area: string) => `Tour.${part}-${area}` as ContractId;

function suiteOf(
  name: Member,
  part: string,
  { parts = ["root"], isPlaced = false }: { parts?: string[]; isPlaced?: boolean } = {},
): MemberEntry[] {
  const suite = memberSuite({
    component: name,
    id: (area) => idOf(part, area),
    reference: { ...aPart, parts },
    fixture: (props) => tourOfParts({ [name]: props }),
    statuses: partStatuses,
  });
  const position = idOf(part, stylePosition);
  const entries = isPlaced
    ? [
        ...suite.filter(({ id }) => id !== position),
        positionEntry(position, name, tourOfParts(), placedByTheTour),
      ]
    : suite;
  return [
    ...entries.map((entry) => onMember(name, membersAsWritten, entry)),
    outsideItsRoot(
      name,
      `Tour.${name.slice("Tour".length)}`,
      "Tour or Tour.Root",
      idOf(part, "context.outside"),
    ),
  ];
}

const saidApart = new Set(
  ["parts.stable-class", "statics.classes", stylePosition].map((area) => idOf("compound", area)),
);

export const tourMembers: readonly MemberEntry[] = [
  ...memberSuite({
    component: "TourRoot",
    id: (area) => idOf("compound", area),
    reference: { ...tourReference, parts: ["root"] },
    fixture: (props) => tourOfParts({ TourRoot: props }),
    statuses,
  }).filter(({ id }) => !saidApart.has(id)),
  positionEntry(idOf("compound", stylePosition), "TourRoot", tourOfParts(), inTheTopLayer),
  {
    id: idOf("compound", "statics.classes"),
    says: "TourRoot: TourRoot.classes maps each part it can style to its stable class",
    about: "every part",
    fixture: tourOfParts(),
    assert: ({ exports, classOf }) => {
      expect(Reflect.get(Object(exports.TourRoot), "classes"), "static classes").toEqual(
        Object.fromEntries(tourReference.parts.map((part) => [part, classOf({ part })])),
      );
    },
    status: "holds",
  },
  ...suiteOf("TourOverlay", "overlay", { parts: ["root", "spotlight"] }),
  ...suiteOf("TourTooltip", "tooltip", { isPlaced: true }),
  ...suiteOf("TourCloseButton", "close"),
  ...suiteOf("TourTitle", "title"),
  ...suiteOf("TourBody", "body"),
  ...suiteOf("TourNavigation", "navigation", {
    parts: ["root", "navigationButton", "stepCounter"],
  }),
  ...suiteOf("TourBeacon", "beacon", { parts: ["root", "beaconPulse"], isPlaced: true }),
];
