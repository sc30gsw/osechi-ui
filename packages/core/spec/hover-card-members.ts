import type { ComponentName, ContractId, Fixture, Props, Reference } from "#/spec/format.ts";
import { hoverCardReference, openCard } from "#/spec/hover-card-reference.ts";
import { expectStyleProps, layoutStatuses, stylePropCases } from "#/spec/shared.ts";
import { type MemberEntry, memberSuite, onMember, outsideItsRoot } from "#/spec/system-props.ts";

const name = "HoverCardDropdown";
const membersAsWritten: readonly ComponentName[] = ["HoverCardTarget", "Box", name];

const aPart = {
  ...hoverCardReference,
  props: [],
  parts: ["root", "arrow"],
  exports: [],
} as const satisfies Reference;

const heldByHoverCard = {
  vars: undefined,
  "static varsResolver": undefined,
  renderRoot: undefined,
  "mod over the component's data attributes": undefined,
} as const;

const statuses = { ...layoutStatuses, ...heldByHoverCard, "static classes": "holds" } as const;

const idOf = (area: string) => `HoverCard.dropdown-${area}` as ContractId;

const dropdown = (props: Props): Fixture => openCard({ withArrow: true }, { ofDropdown: props });

const position: MemberEntry = {
  id: idOf("style-props.position"),
  says: "HoverCardDropdown: the style props flex and display each change their properties on the root, which take back their values when the prop is taken away",
  about: "every part",
  fixture: dropdown({}),
  assert: (rendered) =>
    expectStyleProps(
      rendered,
      stylePropCases.filter(([prop]) => prop === "flex" || prop === "display"),
    ),
  status: "holds",
};

const placed = new Set([position.id, idOf("style-props.margins")]);

export const hoverCardMembers: readonly MemberEntry[] = [
  ...memberSuite({ component: name, id: idOf, reference: aPart, fixture: dropdown, statuses })
    .filter(({ id }) => !placed.has(id))
    .concat(position)
    .map((entry) => onMember(name, membersAsWritten, entry)),
  outsideItsRoot(name, "HoverCard.Dropdown", "HoverCard", idOf("context.outside")),
  outsideItsRoot(
    "HoverCardTarget",
    "HoverCard.Target",
    "HoverCard",
    "HoverCard.target-context.outside",
  ),
];
