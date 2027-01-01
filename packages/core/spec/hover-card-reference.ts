import { expect } from "vite-plus/test";
import { atRest, unbuilt } from "#/spec/fixtures.ts";
import type { Children, FunctionEntry, Node, Props, Reference, Rendered } from "#/spec/format.ts";
import { soon } from "#/spec/popover-reference.ts";
import { pointerEnters } from "#/spec/tooltip-reference.ts";

export const hoverCardReference = {
  props: [
    "initiallyOpened",
    "onOpen",
    "onClose",
    "onDismiss",
    "openDelay",
    "closeDelay",
    "events",
    "interactive",
    "role",
    "withRoles",
    "closeOnEscape",
    "closeOnClickOutside",
    "returnFocus",
    "trapFocus",
    "disabled",
    "position",
    "offset",
    "width",
    "radius",
    "shadow",
    "zIndex",
    "withArrow",
    "withOverlay",
    "overlayProps",
    "keepMounted",
    "withinPortal",
    "portalProps",
    "transitionProps",
    "id",
    "children",
  ],
  parts: ["dropdown", "arrow", "overlay"],
  variables: [],
  exports: ["HoverCardTarget", "HoverCardDropdown", "HoverCardGroup"],
  polymorphic: false,
  stateFromTheSdk: true,
} as const satisfies Reference;

export type HoverCardEntry = FunctionEntry<typeof hoverCardReference>;

const target = (name: string, left: number): Node<"Box"> =>
  unbuilt(
    "Box",
    {
      component: "button",
      type: "button",
      style: {
        position: "fixed",
        left: `${left}px`,
        top: "200px",
        width: "100px",
        height: "40px",
      },
    },
    name,
  );

export type Around = {
  readonly ofDropdown?: Props;
  readonly name?: string;
  readonly left?: number;
};

export function hoverCard(
  props: Props = {},
  { ofDropdown = {}, name = "Hana", left = 150 }: Around = {},
  content: Children = [unbuilt("Box", { component: "button", type: "button" }, "Follow")],
): Node<"HoverCard"> {
  return unbuilt(
    "HoverCard",
    { closeDelay: 0, withinPortal: false, transitionProps: { duration: 0 }, ...props },
    [
      unbuilt("HoverCardTarget", {}, [target(name, left)]),
      unbuilt("HoverCardDropdown", ofDropdown, content),
    ],
  );
}

export const openCard = (props: Props = {}, around?: Around): Node<"HoverCard"> =>
  hoverCard({ initiallyOpened: true, ...props }, around);

type Shown = Pick<Rendered, "all" | "at">;

export const cardsOf = ({ all }: Pick<Rendered, "all">) =>
  all({ of: "HoverCardDropdown", part: "root" });

export const cardOf = ({ at }: Pick<Rendered, "at">) =>
  at({ of: "HoverCardDropdown", part: "root" });

export const openCards = (rendered: Pick<Rendered, "all">) =>
  cardsOf(rendered).filter((card) => card.matches(":popover-open") && card.checkVisibility());

export const shows = (rendered: Pick<Rendered, "all">, is = true) =>
  soon(() => expect(openCards(rendered), "the open cards").toHaveLength(is ? 1 : 0));

export async function staysClosed(rendered: Shown): Promise<void> {
  await atRest();
  expect(openCards(rendered), "the open cards").toHaveLength(0);
}

export async function staysOpen(rendered: Shown): Promise<void> {
  await atRest();
  expect(openCards(rendered), "the open cards").toHaveLength(1);
}

export async function opensUnderThePointer(
  rendered: Pick<Rendered, "all" | "root">,
  pointerType?: string,
): Promise<void> {
  pointerEnters(rendered.root, pointerType);
  await shows(rendered);
}
