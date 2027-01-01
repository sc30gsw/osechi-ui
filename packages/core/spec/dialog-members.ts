import { expect } from "vite-plus/test";
import type { ComponentName, ContractId, Fixture, Props, Reference } from "#/spec/format.ts";
import { expectStyleProps, layoutStatuses, stylePropCases } from "#/spec/shared.ts";
import { type MemberEntry, memberSuite, onMember, outsideItsRoot } from "#/spec/system-props.ts";

const statuses = {
  ...layoutStatuses,
  "static classes": "holds",
  "mod over the component's data attributes": undefined,
  renderRoot: undefined,
} as const;

const memberStatuses = { ...statuses, vars: undefined, "static varsResolver": undefined } as const;

type StyleProp = (typeof stylePropCases)[number];

const named = (...names: readonly string[]) =>
  stylePropCases.filter(([prop]) => names.includes(prop));

const placeProps = named("top", "left", "bottom", "right", "inset", "flex");

const positioned = (position: "absolute" | "relative") => ({
  "style-props.position": [
    ["pos", position, ["position"], position],
    ...placeProps,
    ...named("display"),
  ] as const satisfies readonly StyleProp[],
});

type OwnStyleProps = Readonly<Record<string, readonly StyleProp[]>>;

export const topLayerStyleProps: OwnStyleProps = positioned("absolute");

export const headerStyleProps: OwnStyleProps = positioned("relative");

export const titleStyleProps: OwnStyleProps = {
  "style-props.fonts": [
    ["fw", 300, ["font-weight"], "300"],
    ...named("ff", "fz", "lts", "ta", "lh", "fs", "tt", "td"),
  ],
};

export const bodyStyleProps: OwnStyleProps = {
  "style-props.paddings": [
    ["pt", 8, ["padding-top"], "8px"],
    ...named("p", "px", "py", "pb", "pl", "pr", "ps", "pe", "pis", "pie"),
  ],
};

function stylePropsEntry(
  id: ContractId,
  component: ComponentName,
  shown: Fixture,
  props: readonly StyleProp[],
): MemberEntry {
  return {
    id,
    says: `${component}: the style props ${props.map(([prop]) => prop).join(", ")} each change their properties on the root, which take back their values when the prop is taken away`,
    about: "every part",
    fixture: shown,
    assert: (rendered) => expectStyleProps(rendered, props),
    status: "holds",
  };
}

const aPart = {
  props: [],
  variables: [],
  exports: [],
  polymorphic: false,
  stateFromTheSdk: true,
} as const satisfies Omit<Reference, "parts">;

type Family = "Modal" | "Drawer";

type Member<Of extends Family> = Extract<ComponentName, `${Of}${string}`>;

type Dialog<Of extends Family> = {
  readonly family: Of;
  readonly reference: Reference & {
    readonly polymorphic: false;
    readonly stateFromTheSdk: true;
  };
  readonly members: readonly {
    readonly name: Member<Of>;
    readonly part: string;
    readonly parts?: readonly string[];
    readonly styleProps?: OwnStyleProps;
  }[];
  readonly whole: (props: Props) => Fixture;
  readonly compound: (props: Props) => Fixture;
  readonly parted: (of: (each: Member<Of>) => Props) => Fixture;
};

export function dialogMembers<Of extends Family>({
  family,
  reference,
  members,
  whole,
  compound,
  parted,
}: Dialog<Of>): readonly MemberEntry[] {
  const idOf = (area: string) => `${family}.${area}` as ContractId;
  const rootName = `${family}Root` as const;
  const names = members.map(({ name }) => name);
  const withProps = (name: Member<Of>, props: Props) =>
    parted((each) => (each === name ? props : {}));

  const partEntries = ({
    name,
    part,
    parts = ["root"],
    styleProps = {},
  }: (typeof members)[number]) => {
    const suite = memberSuite({
      component: name,
      id: (area) => idOf(`${part}-${area}`),
      reference: { ...aPart, parts },
      fixture: (props) => withProps(name, props),
      statuses: memberStatuses,
    });
    const own = Object.entries(styleProps).map(([area, props]) =>
      stylePropsEntry(idOf(`${part}-${area}`), name, withProps(name, {}), props),
    );
    const replaced = new Set(own.map(({ id }) => id));
    return [
      ...[...suite.filter(({ id }) => !replaced.has(id)), ...own].map((entry) =>
        onMember(name, names, entry),
      ),
      outsideItsRoot(
        name,
        `${family}.${name.slice(family.length)}`,
        `${family}.Root`,
        idOf(`${part}-context.outside`),
      ),
    ];
  };

  const compoundId = (area: string) => idOf(`compound-${area}`);
  const itsPartsApart = new Set(["parts.stable-class", "statics.classes"].map(compoundId));

  return [
    ...memberSuite({
      component: family,
      id: idOf,
      reference: { ...reference, varsResolver: false },
      fixture: whole,
      statuses,
    }),
    ...memberSuite({
      component: rootName,
      id: compoundId,
      reference: { ...reference, parts: ["root"] },
      fixture: compound,
      statuses,
    }).filter(({ id }) => !itsPartsApart.has(id)),
    {
      id: compoundId("statics.classes"),
      says: `${rootName}: ${rootName}.classes maps each part it can style to its stable class`,
      about: "every part",
      fixture: compound({}),
      assert: ({ exports, classOf }) => {
        expect(Reflect.get(Object(exports[rootName]), "classes"), "static classes").toEqual(
          Object.fromEntries(reference.parts.map((part) => [part, classOf({ part })])),
        );
      },
      status: "holds",
    },
    ...members.flatMap(partEntries),
  ];
}
