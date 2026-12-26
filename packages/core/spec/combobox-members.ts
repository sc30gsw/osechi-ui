import type { ContractId, Fixture, Node, Props, Reference } from "#/spec/format.ts";
import { expectRefusedOutside, fixture, unbuilt } from "#/spec/fixtures.ts";
import { heldOpen, pickButton } from "#/spec/combobox-reference.ts";
import { onTheMember } from "#/spec/member-fixture.ts";
import { expectStyleProps, layoutStatuses, stylePropCases } from "#/spec/shared.ts";
import { type MemberEntry, memberSuite, seenFrom } from "#/spec/system-props.ts";

const statuses = {
  ...layoutStatuses,
  "static classes": "holds",
  "mod over the component's data attributes": undefined,
  renderRoot: undefined,
  vars: undefined,
  "static varsResolver": undefined,
} as const;

type Member =
  | "ComboboxDropdown"
  | "ComboboxSearch"
  | "ComboboxHeader"
  | "ComboboxOptions"
  | "ComboboxGroup"
  | "ComboboxOption"
  | "ComboboxEmpty"
  | "ComboboxFooter"
  | "ComboboxChevron";

const places: readonly Member[] = [
  "ComboboxDropdown",
  "ComboboxSearch",
  "ComboboxHeader",
  "ComboboxOptions",
  "ComboboxGroup",
  "ComboboxOption",
  "ComboboxEmpty",
  "ComboboxFooter",
  "ComboboxChevron",
];

const partsBeforeTheDropdown = 3;

export function everyPart(
  of: Partial<Record<Member, Props>> = {},
  props: Props = {},
): Node<"Combobox"> {
  return unbuilt(
    "Combobox",
    {
      withinPortal: false,
      store: heldOpen,
      withArrow: true,
      size: "xl",
      dropdownPadding: 23,
      ...props,
    },
    [
      unbuilt("ComboboxTarget", {}, [pickButton()]),
      unbuilt("ComboboxDropdown", of.ComboboxDropdown ?? {}, [
        unbuilt("ComboboxSearch", {
          "aria-label": "Search",
          leftSection: "L",
          bottomSection: "B",
          ...of.ComboboxSearch,
        }),
        unbuilt("ComboboxHeader", of.ComboboxHeader ?? {}, "Header"),
        unbuilt("ComboboxOptions", { "aria-label": "Fruit", ...of.ComboboxOptions }, [
          unbuilt("ComboboxGroup", { label: "Citrus", ...of.ComboboxGroup }, [
            unbuilt("ComboboxOption", { value: "lemon", ...of.ComboboxOption }, "Lemon"),
          ]),
        ]),
        unbuilt("ComboboxEmpty", of.ComboboxEmpty ?? {}, "Nothing found"),
        unbuilt("ComboboxFooter", of.ComboboxFooter ?? {}, "Footer"),
        unbuilt("ComboboxChevron", of.ComboboxChevron ?? {}),
      ]),
    ],
  );
}

const aPart = {
  props: [],
  parts: ["root"],
  variables: [],
  exports: [],
  polymorphic: false,
  stateFromTheSdk: true,
} as const satisfies Reference;

type Described = {
  readonly parts?: readonly string[];
  readonly control?: string;
  readonly without?: readonly string[];
};

function inPlace(name: Member, entry: MemberEntry): MemberEntry {
  const place = partsBeforeTheDropdown + places.indexOf(name);
  return {
    ...entry,
    fixture: onTheMember(name, entry.fixture),
    assert: (rendered) => entry.assert(seenFrom(name, place, rendered)),
  };
}

const idOf = (part: string, area: string) => `Combobox.${part}-${area}` as ContractId;

function suiteOf(
  name: Member,
  part: string,
  { parts = aPart.parts, control, without = [] }: Described = {},
): MemberEntry[] {
  const left = new Set(without.map((area) => idOf(part, area)));
  return memberSuite({
    component: name,
    id: (area) => idOf(part, area),
    reference: { ...aPart, parts },
    fixture: (props: Props): Fixture => everyPart({ [name]: props }),
    statuses,
    ...(control === undefined ? {} : { control }),
  })
    .filter(({ id }) => !left.has(id))
    .map((entry) => inPlace(name, entry));
}

function outside(name: Member, part: string): MemberEntry {
  const member = `Combobox.${name.slice("Combobox".length)}`;
  return {
    id: idOf(part, "context.outside"),
    says: `${name}: outside a Combobox it throws an error that names both`,
    about: "every part",
    fixture: fixture("Box", {}),
    assert: (rendered) => expectRefusedOutside(rendered, name, { member, root: "Combobox" }),
    status: "holds",
  };
}

function holdsItsChildren(name: Member, part: string, text: string): MemberEntry {
  return {
    id: idOf(part, "root.children"),
    says: `${name}: its element holds its children`,
    about: "every part",
    fixture: everyPart(),
    assert: ({ at }) => {
      const { textContent } = at({ of: name, part: "root" });
      if (!textContent.includes(text)) throw new Error(`${name} shows "${textContent}".`);
    },
    status: "holds",
  };
}

const simple = [
  ["ComboboxHeader", "header", "Header"],
  ["ComboboxOptions", "options", "Lemon"],
  ["ComboboxOption", "option", "Lemon"],
  ["ComboboxEmpty", "empty", "Nothing found"],
  ["ComboboxFooter", "footer", "Footer"],
] as const;

const dropdownPosition: MemberEntry = inPlace("ComboboxDropdown", {
  id: idOf("dropdown", "style-props.position"),
  says: "ComboboxDropdown: the style props flex and display each change their properties on the root, which take back their values when the prop is taken away",
  about: "every part",
  fixture: everyPart(),
  assert: (rendered) =>
    expectStyleProps(
      rendered,
      stylePropCases.filter(([prop]) => prop === "flex" || prop === "display"),
    ),
  status: "holds",
});

export const comboboxMembers: readonly MemberEntry[] = [
  ...simple.flatMap(([name, part, text]) => [
    ...suiteOf(name, part),
    outside(name, part),
    holdsItsChildren(name, part, text),
  ]),
  ...suiteOf("ComboboxGroup", "group", { parts: ["root", "label"] }),
  outside("ComboboxGroup", "group"),
  holdsItsChildren("ComboboxGroup", "group", "Lemon"),
  ...suiteOf("ComboboxDropdown", "dropdown", {
    parts: ["root", "arrow"],
    without: ["style-props.position", "style-props.margins", "size.data"],
  }),
  dropdownPosition,
  outside("ComboboxDropdown", "dropdown"),
  holdsItsChildren("ComboboxDropdown", "dropdown", "Lemon"),
  ...suiteOf("ComboboxSearch", "search", {
    parts: ["root", "input", "section", "bottomSection"],
    control: "input",
  }),
  outside("ComboboxSearch", "search"),
  ...suiteOf("ComboboxChevron", "chevron"),
];
