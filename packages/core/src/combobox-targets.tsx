import type { JSX } from "@solidjs/web";
import { merge, omit } from "solid-js";
import { useCombobox } from "#/src/combobox-context.ts";
import {
  type ComboboxTargetAttributes,
  type ComboboxTargetOptions,
  createComboboxTargetProps,
} from "#/src/create-combobox-target-props.ts";
import { defaultsWithoutLook, extend, withDefaults, withProps } from "#/src/parts.ts";
import { usePopover } from "#/src/popover-context.ts";
import { SoleTarget } from "#/src/sole-target.tsx";

type OnTheElement = Omit<
  JSX.HTMLAttributes<HTMLElement>,
  "children" | "class" | "style" | "ref"
> & {
  /** Goes on the element next to its own classes. */
  class?: JSX.ClassValue;
};

type GivenAnyway = {
  readonly class?: JSX.ClassValue;
  readonly ref: ((element: HTMLElement) => void)[];
};

/** @public */
export type ComboboxTargetChildProps = ComboboxTargetAttributes & GivenAnyway;

/** @public */
export type ComboboxDropdownTargetChildProps = GivenAnyway;

/** @public */
export type ComboboxTargetProps = OnTheElement &
  Omit<ComboboxTargetOptions, "onKeyDown" | "onClick" | "readOnly"> & {
    /** The element that opens the Combobox, or a function that is given its props and spreads them on the component it returns. An `Input`, or a component built on it such as `TextInput`, puts them on its field, also when it is inside another element. The `class` goes on the outermost element, once the page runs. On any other element the browser adds them once the page runs, so the server's HTML of it has no ARIA attributes. There, an `onKeyDown` of the element itself runs after the Combobox has answered the key, so give one that must run first to this part, and its `readonly` is read once. */
    children: JSX.Element | ((props: ComboboxTargetChildProps) => JSX.Element);
  };

/** @public */
export type ComboboxEventsTargetProps = ComboboxTargetProps;

/** @public */
export type ComboboxDropdownTargetProps = OnTheElement & {
  /** The element the dropdown is placed by, or a function that is given its props and spreads them on the component it returns. */
  children: JSX.Element | ((props: ComboboxDropdownTargetChildProps) => JSX.Element);
};

const answersKeys = {
  targetType: "input",
  withAriaAttributes: true,
  withKeyboardNavigation: true,
  withExpandedAttribute: true,
  autocomplete: "off",
} as const;

const ownKeys = [
  "children",
  "targetType",
  "withAriaAttributes",
  "withKeyboardNavigation",
  "withExpandedAttribute",
  "autocomplete",
] as const;

const refusalOf = (part: string) =>
  `${part} takes one element, a component that renders one, or a function that returns one. Text, a number, a fragment and several elements are not supported.`;

function targetGiven(
  props: ComboboxTargetProps,
  ref: ComboboxTargetChildProps["ref"],
): ComboboxTargetChildProps {
  const answers = createComboboxTargetProps(props);
  return merge(answers, omit(props, ...ownKeys), {
    onKeyDown: answers.onKeyDown,
    onClick: answers.onClick,
    ref,
  }) as ComboboxTargetChildProps;
}

const targetDefaults = defaultsWithoutLook<ComboboxTargetProps>("ComboboxTarget")(answersKeys);

/** @public */
export function ComboboxTarget(rawProps: ComboboxTargetProps): JSX.Element {
  const props = withDefaults(targetDefaults, rawProps);
  const { store } = useCombobox("Combobox.Target");
  const popover = usePopover("Combobox.Target");
  const given = targetGiven(props, [store.targetRef, popover.floating.setTargetWithoutTrigger]);
  return (
    <SoleTarget<ComboboxTargetChildProps>
      given={given}
      refusal={refusalOf("Combobox.Target")}
      toTheFieldInside
    >
      {props.children}
    </SoleTarget>
  );
}

ComboboxTarget.extend = extend<ComboboxTargetProps>;
ComboboxTarget.withProps = withProps(ComboboxTarget);

const eventsTargetDefaults =
  defaultsWithoutLook<ComboboxEventsTargetProps>("ComboboxEventsTarget")(answersKeys);

/** @public */
export function ComboboxEventsTarget(rawProps: ComboboxEventsTargetProps): JSX.Element {
  const props = withDefaults(eventsTargetDefaults, rawProps);
  const { store } = useCombobox("Combobox.EventsTarget");
  const given = targetGiven(props, [store.targetRef]);
  return (
    <SoleTarget<ComboboxTargetChildProps>
      given={given}
      refusal={refusalOf("Combobox.EventsTarget")}
      toTheFieldInside
    >
      {props.children}
    </SoleTarget>
  );
}

ComboboxEventsTarget.extend = extend<ComboboxEventsTargetProps>;
ComboboxEventsTarget.withProps = withProps(ComboboxEventsTarget);

const dropdownTargetDefaults = defaultsWithoutLook<ComboboxDropdownTargetProps>(
  "ComboboxDropdownTarget",
)({});

/** @public */
export function ComboboxDropdownTarget(rawProps: ComboboxDropdownTargetProps): JSX.Element {
  const props = withDefaults(dropdownTargetDefaults, rawProps);
  useCombobox("Combobox.DropdownTarget");
  const popover = usePopover("Combobox.DropdownTarget");
  const given = merge(omit(props, "children"), {
    ref: [popover.floating.setTargetWithoutTrigger],
  });
  return (
    <SoleTarget<ComboboxDropdownTargetChildProps>
      given={given}
      refusal={refusalOf("Combobox.DropdownTarget")}
    >
      {props.children}
    </SoleTarget>
  );
}

ComboboxDropdownTarget.extend = extend<ComboboxDropdownTargetProps>;
ComboboxDropdownTarget.withProps = withProps(ComboboxDropdownTarget);
