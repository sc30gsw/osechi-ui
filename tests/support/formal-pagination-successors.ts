import {
  givesFocusAway,
  inThePlaceOf,
  isAtEnd,
  landingOrder,
  lastPage,
  type PaginationEdge,
} from "#/packages/core/src/pagination-states.ts";
import type { Successor } from "#/scripts/formal/differential.ts";
import { booleanIn, numberIn, stringIn, type Vars } from "#/scripts/formal/tla-value.ts";

const where = "Pagination";
const numbers = [1, 2, 3];
const leading: readonly PaginationEdge[] = ["first", "previous"];
const trailing: readonly PaginationEdge[] = ["next", "last"];
const edges = [...leading, ...trailing];

type Held = { page: number; total: number; disabled: boolean };

const isEdge = (place: string): place is PaginationEdge => edges.some((edge) => edge === place);

function positionOf({ page, total }: Held) {
  return { active: page, first: 1, last: lastPage(total, 1) };
}

function enabledControls(held: Held): string[] {
  if (held.disabled) return [];
  const { first, last } = positionOf(held);
  const open = (edge: PaginationEdge) => !isAtEnd(edge, positionOf(held));
  const pages = numbers.filter((number) => number >= first && number <= last);
  return [
    ...leading.filter(open),
    ...pages.map((number) => `p${number}`),
    ...trailing.filter(open),
  ];
}

export function paginationSuccessors(
  vars: Vars,
  gives: typeof givesFocusAway = givesFocusAway,
): Successor[] {
  const owner = stringIn(vars.owner, where);
  const focus = stringIn(vars.focus, where);
  const owed = stringIn(vars.owed, where);
  const held = {
    page: numberIn(vars.page, where),
    total: numberIn(vars.total, where),
    disabled: booleanIn(vars.disabled, where),
  };
  const enabled = enabledControls(held);

  const focusAfter = (next: Held): string => {
    const controls = enabledControls(next);
    const giver = edges.find((edge) =>
      gives({
        ended: !next.disabled && isAtEnd(edge, positionOf(next)),
        pressed: owed === edge,
        focus: focus === edge ? "control" : focus === "nowhere" ? "nowhere" : "elsewhere",
      }),
    );
    if (giver !== undefined) {
      const active = controls.find((control) => control === `p${next.page}`);
      return landingOrder(giver, active, controls)[0] ?? "nowhere";
    }
    const isAPage = (control: string) => numbers.some((number) => control === `p${number}`);
    if (isAPage(focus) && !controls.includes(focus)) {
      return inThePlaceOf(Number(focus.slice(1)) - 1, controls.filter(isAPage)) ?? "nowhere";
    }
    return focus === "elsewhere" || controls.includes(focus) ? focus : "nowhere";
  };
  const become = (label: string, change: Partial<Held>, pressed = owed): Successor => {
    const next = { ...held, ...change };
    const moved =
      next.page !== held.page || next.total !== held.total || next.disabled !== held.disabled;
    return {
      label,
      to: { ...vars, ...next, focus: focusAfter(next), owed: moved ? "none" : pressed },
    };
  };
  const askedBy = (control: string) => {
    const last = lastPage(held.total, 1);
    if (control === "first") return 1;
    if (control === "last") return last;
    if (control === "previous") return Math.min(held.page - 1, last);
    if (control === "next") return Math.min(held.page + 1, last);
    return Number(control.slice(1));
  };

  const presses = () => {
    if (!enabled.includes(focus)) return [];
    const pressed = isEdge(focus) ? focus : "none";
    const asked = { page: askedBy(focus) };
    return owner === "own"
      ? [become("press", asked, pressed)]
      : [become("take", asked, pressed), become("refuse", {}, pressed)];
  };
  const writes = numbers.filter(
    (number) => owner === "app" && number !== held.page && number <= held.total,
  );
  return [
    ...[...enabled, "elsewhere", "nowhere"]
      .filter((place) => place !== focus)
      .map((place) => ({
        label: `focus_${place}`,
        to: { ...vars, focus: place, owed: place === "nowhere" ? owed : "none" },
      })),
    ...(focus === "nowhere" && owed === "none"
      ? []
      : [{ label: "leave", to: { ...vars, focus: "nowhere", owed: "none" } }]),
    ...presses(),
    ...writes.map((number) => become(`write_${number}`, { page: number })),
    ...numbers
      .filter((number) => number !== held.total)
      .map((number) => become(`resize_${number}`, { total: number })),
    become("switch", { disabled: !held.disabled }),
  ];
}
