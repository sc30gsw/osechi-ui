import { TLA } from "tla";
import {
  type ClaimChange,
  claimStep,
  fieldHolderOf,
  holdsTheField,
  inputLook,
  type InputWiring,
  inputWiring,
  unheldInputWiring,
  wrapperMessage,
} from "#/packages/core/src/input-states.ts";

type Input = 1 | 2;
type Message = "error" | "success" | "description";
type Shown = {
  id: boolean;
  required: boolean;
  ariaRequired: boolean;
  labelledBy: boolean;
  describedBy: Message[];
  look: "rest" | "error" | "success";
};

const both: readonly Input[] = [1, 2];

let alive: Input[] = [];
let marked!: boolean;
let required = false;
let withAsterisk: "unset" | "shown" | "hidden" = "unset";
let withAria!: boolean;
let labelIsDiv!: boolean;
let error = false;
let success = false;
let invalid = false;
let label: 0 | Input = 0;
let asterisk!: boolean;
let inputs: ["unmounted" | Shown, "unmounted" | Shown] = ["unmounted", "unmounted"];

const heldWiring = (): InputWiring =>
  inputWiring({
    required,
    marked,
    withAsterisk: withAsterisk === "unset" ? undefined : withAsterisk === "shown",
    withAria,
    labelIsDiv,
    message: wrapperMessage({
      error: error ? "error" : undefined,
      success: success ? "success" : undefined,
    }),
    shown: { label: true, description: true },
  });

if (asterisk !== marked) process.exit();

const shownBy = (input: Input): "unmounted" | Shown => {
  if (!alive.includes(input)) return "unmounted";
  const holds = holdsTheField(alive, input);
  const wiring = holds ? heldWiring() : unheldInputWiring({ required, withAria });
  return {
    id: holds,
    required: wiring.required,
    ariaRequired: wiring.ariaRequired,
    labelledBy: wiring.labelledBy,
    describedBy: [...wiring.describedBy],
    look: inputLook({
      error: invalid,
      success: false,
      withErrorStyles: true,
      withSuccessStyles: true,
    }),
  };
};

const render = () => {
  asterisk = heldWiring().asterisk;
  inputs = [shownBy(1), shownBy(2)];
};

const claim = (change: ClaimChange<Input>) => {
  const step = claimStep<Input>(alive, change);
  alive = [...step.alive];
  if (step.holderChanged) label = fieldHolderOf<Input>(alive) ?? 0;
  render();
};

const isList = (expected: readonly Input[]) =>
  alive.length === expected.length && alive.every((input, at) => input === expected[at]);

export const mount = (input: Input) => {
  if (alive.includes(input)) return;
  const before = alive;
  claim({ joins: input });
  if (!isList([...before, input])) throw new Error("anInputJoinsAtTheEnd");
};

export const unmount = (input: Input) => {
  if (!alive.includes(input)) return;
  const before = alive;
  claim({ leaves: input });
  if (!isList(before.filter((each) => each !== input))) throw new Error("anInputLeavesAlone");
};

export const toggleRequired = () => {
  required = !required;
  render();
};

export const nextAsterisk = () => {
  if (withAsterisk === "unset") withAsterisk = "shown";
  else withAsterisk = withAsterisk === "shown" ? "hidden" : "unset";
  render();
};

export const toggleError = () => {
  error = !error;
  render();
};

export const toggleSuccess = () => {
  success = !success;
  render();
};

export const toggleInvalid = () => {
  invalid = !invalid;
  render();
};

const shownOf = (input: Input) => (input === 1 ? inputs[0] : inputs[1]);

const everyMounted = (holds: (shown: Shown, input: Input) => boolean) =>
  alive.every((input) => {
    const shown = shownOf(input);
    return shown !== "unmounted" && holds(shown, input);
  });

const isDescribedBy = (shown: Shown, expected: readonly Message[]) =>
  shown.describedBy.length === expected.length &&
  shown.describedBy.every((message, at) => message === expected[at]);

const showsAnAsterisk = () => (withAsterisk === "unset" ? marked : withAsterisk === "shown");

const messagesNow = (): readonly Message[] => {
  if (error) return ["error", "description"];
  return success ? ["success", "description"] : ["description"];
};

export const theFirstMountedInputAloneHoldsTheField = () =>
  everyMounted(({ id }, input) => id === (input === alive[0]));

export const theLabelNamesTheHolder = () => label === (alive.length === 0 ? 0 : alive[0]);

export const theAsteriskIsAsGivenOrAsMarked = () => asterisk === showsAnAsterisk();

export const onlyTheHolderIsWiredAndOnlyWithAria = () =>
  everyMounted((shown) => {
    const isWired = shown.id && withAria;
    return (
      shown.labelledBy === (isWired && labelIsDiv) &&
      shown.ariaRequired === (isWired && !required && showsAnAsterisk()) &&
      isDescribedBy(shown, isWired ? messagesNow() : [])
    );
  });

export const everyRequiredInputIsRequiredNatively = () =>
  everyMounted((shown) => shown.required === required);

export const anInputLooksLikeItsOwnError = () =>
  everyMounted((shown) => shown.look === (invalid ? "error" : "rest"));

export const unmountedInputsShowNothing = () =>
  both.every((input) => alive.includes(input) || shownOf(input) === "unmounted");

type Before = { alive: Input[] };

export const aHolderKeepsTheFieldUntilItUnmounts = TLA.always(
  (before: Before) =>
    before.alive.length === 0 || !alive.includes(before.alive[0]) || alive[0] === before.alive[0],
);
