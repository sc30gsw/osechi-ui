import { acceptsTheRequest } from "#/packages/core/src/accordion-request.ts";
import { movementKeys, stepPastDisabled } from "#/packages/core/src/roving-step.ts";

type Control = 0 | 1 | 2;
type Items = [] | [0] | [1] | [2] | [0, 1] | [0, 2] | [1, 2] | [0, 1, 2];

const controls: readonly Control[] = [0, 1, 2];

let disabled!: [] | [0] | [1] | [2] | [0, 1] | [0, 2] | [1, 2];
let multiple!: boolean;
let keepsOne!: boolean;
let loop!: boolean;
let open: Items = [];
let focused: -1 | Control = -1;

const has = (items: readonly Control[], control: Control) => items.includes(control);

const isEnabled = (control: Control) => !has(disabled, control);

const enabled = () => controls.filter(isEnabled);

const inOrder = (items: readonly Control[]) =>
  controls.filter((control) => items.includes(control)) as Items;

const isSame = (one: readonly Control[], other: readonly Control[]) =>
  one.length === other.length && one.every((control) => other.includes(control));

const toggled = (control: Control): readonly Control[] => {
  if (!has(open, control)) return multiple ? [...open, control] : [control];
  if (!multiple && keepsOne) return open;
  return (open as readonly Control[]).filter((each) => each !== control);
};

export const pressControl = (control: Control) => {
  if (!isEnabled(control)) return;
  open = inOrder(toggled(control));
  focused = control;
};

const wantedAfter = (key: string, from: Control): Control | undefined => {
  const on = enabled();
  if (key === "Home") return on[0];
  if (key === "End") return on.at(-1);
  if (key === "ArrowDown") return on.find((control) => control > from) ?? (loop ? on[0] : from);
  return on.findLast((control) => control < from) ?? (loop ? on.at(-1) : from);
};

export const press = (key: "ArrowDown" | "ArrowUp" | "Home" | "End") => {
  if (focused === -1) return;
  const wanted = wantedAfter(key, focused);
  const step = stepPastDisabled(
    controls.map((control) => !isEnabled(control)),
    focused,
    key,
    { vertical: true, rightToLeft: false, loop },
    "everyMove",
  );
  const answered = movementKeys({ vertical: true, rightToLeft: false });
  if (!step.handled || !answered.includes(key)) throw new Error("anAccordionAnswersEachOfItsKeys");
  focused = step.to as Control;
  if (focused !== wanted) throw new Error("aKeyMovesFocusToTheNextEnabledControl");
};

export const agentSets = (request: Items) => {
  if (!(request as readonly Control[]).every(isEnabled)) return;
  if (!multiple && request.length > 1) return;
  const accepts = acceptsTheRequest<Control>(open, request, multiple, keepsOne);
  const before = open;
  open = accepts ? request : open;
  if (request.length > 0 && !isSame(open, request)) {
    throw new Error("anAgentsRequestThatLeavesAnItemOpenIsTaken");
  }
  if (request.length === 0 && !isSame(open, !multiple && keepsOne ? before : [])) {
    throw new Error("anAgentClosesTheLastItemUnlessOneStaysOpen");
  }
};

export const focusRestsOnAnEnabledControl = () => focused === -1 || isEnabled(focused);

export const aDisabledControlNeverOpensItsItem = () =>
  (open as readonly Control[]).every(isEnabled);

export const oneItemAtMostUnlessMultiple = () => multiple || open.length <= 1;

export const disableCollapseKeepsAnItemOpenOncePressed = () =>
  multiple || !keepsOne || focused === -1 || open.length === 1;
