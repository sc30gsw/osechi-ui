import * as fc from "fast-check";
import {
  type ButtonCase,
  type GivenValue,
  formTypes,
  renderedRootKinds,
  rootKinds,
} from "#/tests/button-oracle.ts";

const word = fc.stringMatching(/^[a-z]{1,6}$/);

const sometimes = <T>(arbitrary: fc.Arbitrary<T>) =>
  fc.option(arbitrary, { nil: undefined, freq: 1 });

const attributesDrawn: fc.Arbitrary<Record<string, GivenValue>> = fc
  .record({
    type: sometimes(fc.constantFrom(...formTypes)),
    href: sometimes(fc.constant("#button-parity")),
    id: sometimes(word),
    role: sometimes(fc.constantFrom("button", "link", "switch")),
    tabIndex: sometimes(fc.constantFrom(0, -1)),
    "data-slot": sometimes(word),
    "data-disabled": sometimes(fc.constantFrom(true, "true")),
    "data-state": sometimes(word),
    "aria-label": sometimes(word),
    "aria-disabled": sometimes(fc.constantFrom("true", "false")),
    "aria-pressed": sometimes(fc.constantFrom("true", "false")),
    "aria-busy": sometimes(fc.constantFrom("true", "false")),
  })
  .map((drawn) => {
    const given: Record<string, GivenValue> = {};
    for (const [key, value] of Object.entries(drawn)) {
      if (value !== undefined) given[key] = value;
    }
    return given;
  });

export type Placement = "props" | "root";
type Drawn = {
  readonly given: ButtonCase;
  readonly handlesClicks: boolean;
  readonly placement: Placement;
};

function placedWhereTheRootTakesThem({
  rootDisabled,
  ...drawn
}: Drawn & { rootDisabled: boolean }): Drawn {
  const { component, renderRoot } = drawn.given;
  if (component === "custom" && renderRoot === undefined) return { ...drawn, placement: "props" };
  return drawn.placement === "root" && rootDisabled
    ? {
        ...drawn,
        given: { ...drawn.given, attributes: { ...drawn.given.attributes, disabled: true } },
      }
    : drawn;
}

export const casesDrawn: fc.Arbitrary<Drawn> = fc
  .record({
    given: fc.record({
      component: fc.constantFrom(...rootKinds),
      renderRoot: sometimes(fc.constantFrom(...renderedRootKinds)),
      disabled: fc.boolean(),
      loading: fc.boolean(),
      attributes: attributesDrawn,
    }),
    handlesClicks: fc.boolean(),
    placement: fc.constantFrom<Placement>("props", "root"),
    rootDisabled: fc.boolean(),
  })
  .map(placedWhereTheRootTakesThem);

export const plainCases: [Drawn][] = rootKinds.flatMap((component) =>
  [undefined, ...renderedRootKinds].map((renderRoot): [Drawn] => [
    {
      given: { component, renderRoot, disabled: false, loading: false, attributes: {} },
      handlesClicks: true,
      placement: "props",
    },
  ]),
);
