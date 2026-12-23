import { expect } from "vite-plus/test";
import { fixture, unbuilt } from "#/spec/fixtures.ts";
import type {
  Address,
  Children,
  ComponentName,
  ContractId,
  Fixture,
  Props,
  Reference,
  Rendered,
} from "#/spec/format.ts";
import { modalReference } from "#/spec/modal-reference.ts";
import { expectStyleProps, layoutStatuses, stylePropCases } from "#/spec/shared.ts";
import { type MemberEntry, memberSuite } from "#/spec/system-props.ts";

const statuses = {
  ...layoutStatuses,
  "static classes": "holds",
  "mod over the component's data attributes": undefined,
  renderRoot: undefined,
} as const;

const memberStatuses = { ...statuses, vars: undefined, "static varsResolver": undefined } as const;

const ofADisplay = [
  "visibility.hidden-from",
  "visibility.visible-from",
  "visibility.light-hidden",
  "visibility.dark-hidden",
  "style-props.position",
  "styles.object",
];

type StyleProp = (typeof stylePropCases)[number];

const named = (...names: readonly string[]) =>
  stylePropCases.filter(([prop]) => names.includes(prop));

const placeProps = named("top", "left", "bottom", "right", "inset", "flex");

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

function withoutADisplay(
  idOf: (area: string) => ContractId,
  component: ComponentName,
  plain: Fixture,
  entries: readonly MemberEntry[],
): MemberEntry[] {
  const left = new Set<ContractId>(ofADisplay.map(idOf));
  return [
    ...entries.filter(({ id }) => !left.has(id)),
    stylePropsEntry(idOf("style-props.position"), component, plain, [
      ...named("pos"),
      ...placeProps,
    ]),
  ];
}

const dialog = (props: Props): Fixture =>
  unbuilt("Modal", { label: "Dialog", opened: true, ...props }, "Body");

const wholeId = (area: string): ContractId => `Modal.${area}` as ContractId;

const whole = withoutADisplay(
  wholeId,
  "Modal",
  dialog({}),
  memberSuite({
    component: "Modal",
    id: wholeId,
    reference: modalReference,
    fixture: dialog,
    statuses,
  }),
);

const members = [
  "ModalOverlay",
  "ModalContent",
  "ModalHeader",
  "ModalTitle",
  "ModalCloseButton",
  "ModalBody",
] as const;

type Member = (typeof members)[number];

function parted(name: Member, props: Props): Fixture {
  const of = (each: Member) => (each === name ? props : {});
  return unbuilt("ModalRoot", { opened: true }, [
    unbuilt("ModalOverlay", of("ModalOverlay")),
    unbuilt("ModalContent", of("ModalContent"), [
      unbuilt("ModalHeader", of("ModalHeader"), [
        unbuilt("ModalTitle", of("ModalTitle"), "Settings"),
        unbuilt("ModalCloseButton", of("ModalCloseButton")),
      ]),
      unbuilt("ModalBody", of("ModalBody"), "Body"),
    ]),
  ]);
}

function fixedOn(name: Member, children: Children, withProps: Props): Children {
  if (typeof children !== "object") return children;
  return children.map((child) => ({
    ...child,
    ...(child.component === name ? { withProps } : {}),
    ...(child.children === undefined ? {} : { children: fixedOn(name, child.children, withProps) }),
  }));
}

function onTheMember(name: Member, { withProps, ...shown }: Fixture): Fixture {
  if (withProps === undefined || shown.children === undefined) return shown;
  return { ...shown, children: fixedOn(name, shown.children, withProps) };
}

const ownStyleProps: Readonly<
  Partial<Record<Member, Readonly<Record<string, readonly StyleProp[]>>>>
> = {
  ModalOverlay: {
    "style-props.position": [
      ["pos", "absolute", ["position"], "absolute"],
      ...placeProps,
      ...named("display"),
    ],
  },
  ModalContent: {
    "style-props.position": [
      ["pos", "absolute", ["position"], "absolute"],
      ...placeProps,
      ...named("display"),
    ],
  },
  ModalHeader: {
    "style-props.position": [
      ["pos", "relative", ["position"], "relative"],
      ...placeProps,
      ...named("display"),
    ],
  },
  ModalTitle: {
    "style-props.fonts": [
      ["fw", 300, ["font-weight"], "300"],
      ...named("ff", "fz", "lts", "ta", "lh", "fs", "tt", "td"),
    ],
  },
};

function seenFrom(name: Member, rendered: Rendered): Rendered {
  const here = (address: Address): Address => ({ of: name, ...address });
  return {
    ...rendered,
    root: rendered.at({ of: name, part: "root" }),
    update: (props) => rendered.update(props, 1 + members.indexOf(name)),
    at: (address) => rendered.at(here(address)),
    all: (address) => rendered.all(here(address)),
    classOf: (address) => rendered.classOf(here(address)),
    parts: (of = name) => rendered.parts(of),
  };
}

const aPart = {
  props: [],
  parts: ["root"],
  variables: [],
  exports: [],
  polymorphic: false,
  stateFromTheSdk: true,
} as const satisfies Reference;

function outside(name: Member, id: ContractId): MemberEntry {
  const member = `Modal.${name.slice("Modal".length)}`;
  return {
    id,
    says: `${name}: outside a Modal.Root it throws an error that names both`,
    about: "every part",
    fixture: fixture("Box", {}),
    assert: ({ exports, update }) => {
      let message = "nothing thrown";
      update({
        children: () => {
          try {
            return Reflect.apply(Object(exports[name]), undefined, [{}]);
          } catch (error) {
            message = String(error);
            return null;
          }
        },
      });
      expect(message, "outside a Modal.Root").toBe(
        `Error: ${member} must be rendered inside Modal.Root.`,
      );
    },
    status: "holds",
  };
}

function partEntries(name: Member, part: string): MemberEntry[] {
  const suite = memberSuite({
    component: name,
    id: (area) => `Modal.${part}-${area}` as ContractId,
    reference: aPart,
    fixture: (props) => parted(name, props),
    statuses: memberStatuses,
  });
  const own = Object.entries(ownStyleProps[name] ?? {}).map(([area, props]) =>
    stylePropsEntry(`Modal.${part}-${area}` as ContractId, name, parted(name, {}), props),
  );
  const replaced = new Set(own.map(({ id }) => id));
  return [
    ...[...suite.filter(({ id }) => !replaced.has(id)), ...own].map((entry): MemberEntry => ({
      ...entry,
      fixture: onTheMember(name, entry.fixture),
      assert: (rendered) => entry.assert(seenFrom(name, rendered)),
    })),
    outside(name, `Modal.${part}-context.outside` as ContractId),
  ];
}

const compound = (props: Props): Fixture =>
  unbuilt("ModalRoot", { opened: true, ...props }, [
    fixture("ModalContent", {}, [fixture("ModalBody", {}, "Body")]),
  ]);

const compoundId = (area: string): ContractId => `Modal.compound-${area}` as ContractId;

const itsPartsApart = new Set<ContractId>(
  ["parts.stable-class", "statics.classes"].map(compoundId),
);

const root = withoutADisplay(
  compoundId,
  "ModalRoot",
  compound({}),
  memberSuite({
    component: "ModalRoot",
    id: compoundId,
    reference: { ...modalReference, parts: ["root"] },
    fixture: compound,
    statuses,
  }).filter(({ id }) => !itsPartsApart.has(id)),
);

const rootClasses: MemberEntry = {
  id: compoundId("statics.classes"),
  says: "ModalRoot: ModalRoot.classes maps each part it can style to its stable class",
  about: "every part",
  fixture: compound({}),
  assert: ({ exports, classOf }) => {
    expect(Reflect.get(Object(exports["ModalRoot"]), "classes"), "static classes").toEqual(
      Object.fromEntries(modalReference.parts.map((part) => [part, classOf({ part })])),
    );
  },
  status: "holds",
};

export const modalMembers: readonly MemberEntry[] = [
  ...whole,
  ...root,
  rootClasses,
  ...partEntries("ModalOverlay", "overlay"),
  ...partEntries("ModalContent", "content"),
  ...partEntries("ModalHeader", "header"),
  ...partEntries("ModalTitle", "title"),
  ...partEntries("ModalCloseButton", "close"),
  ...partEntries("ModalBody", "body"),
];
