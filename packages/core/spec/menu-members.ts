import { onMember, outsideItsRoot, type MemberEntry, memberSuite } from "#/spec/system-props.ts";
import type { ComponentName, ContractId, Fixture, Props, Reference } from "#/spec/format.ts";
import { everyPart, type Member } from "#/spec/menu-reference.ts";
import { expectStyleProps, layoutStatuses, stylePropCases } from "#/spec/shared.ts";

const statuses = {
  ...layoutStatuses,
  "static classes": "holds",
  "mod over the component's data attributes": undefined,
  renderRoot: undefined,
  vars: undefined,
  "static varsResolver": undefined,
} as const;

const membersAsWritten: readonly ComponentName[] = [
  "MenuTarget",
  "Box",
  "MenuDropdown",
  "MenuLabel",
  "MenuItem",
  "MenuCheckboxItem",
  "MenuRadioItem",
  "MenuDivider",
];

const aPart = {
  props: [],
  parts: ["root"],
  variables: [],
  exports: [],
  polymorphic: false,
  stateFromTheSdk: true,
} as const satisfies Reference;

const idOf = (part: string, area: string) => `Menu.${part}-${area}` as ContractId;

function suiteOf(
  name: Member,
  part: string,
  parts: readonly string[] = aPart.parts,
  without: readonly string[] = [],
): MemberEntry[] {
  const left = new Set(without.map((area) => idOf(part, area)));
  return memberSuite({
    component: name,
    id: (area) => idOf(part, area),
    reference: { ...aPart, parts },
    fixture: (props: Props): Fixture => everyPart({ [name]: props }),
    statuses,
  })
    .filter(({ id }) => !left.has(id))
    .map((entry) => onMember(name, membersAsWritten, entry));
}

const outside = (name: Member, part: string): MemberEntry =>
  outsideItsRoot(name, `Menu.${name.slice("Menu".length)}`, "Menu", idOf(part, "context.outside"));

const dropdownPosition: MemberEntry = onMember("MenuDropdown", membersAsWritten, {
  id: idOf("dropdown", "style-props.position"),
  says: "MenuDropdown: the style props flex and display each change their properties on the root, which take back their values when the prop is taken away",
  about: "every part",
  fixture: everyPart(),
  assert: (rendered) =>
    expectStyleProps(
      rendered,
      stylePropCases.filter(([prop]) => prop === "flex" || prop === "display"),
    ),
  status: "holds",
});

export const menuMembers: readonly MemberEntry[] = [
  ...suiteOf(
    "MenuDropdown",
    "dropdown",
    ["root", "arrow"],
    ["style-props.position", "style-props.margins", "size.data"],
  ),
  dropdownPosition,
  outside("MenuDropdown", "dropdown"),
  ...suiteOf(
    "MenuItem",
    "item",
    ["root", "indicator", "body", "label", "description", "section"],
    ["variant.data"],
  ),
  outside("MenuItem", "item"),
  ...suiteOf(
    "MenuCheckboxItem",
    "checkbox-item",
    ["root", "indicator", "label", "section"],
    ["variant.data"],
  ),
  outside("MenuCheckboxItem", "checkbox-item"),
  ...suiteOf(
    "MenuRadioItem",
    "radio-item",
    ["root", "indicator", "label", "section"],
    ["variant.data"],
  ),
  outside("MenuRadioItem", "radio-item"),
  ...suiteOf("MenuLabel", "label"),
  outside("MenuLabel", "label"),
  ...suiteOf("MenuDivider", "divider"),
  outside("MenuDivider", "divider"),
];
