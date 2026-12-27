import type { JSX } from "@solidjs/web";
import { callHandler } from "@osechi/core/authoring";
import { omit } from "solid-js";
import type { StyledPart } from "#/src/internal-date-list.tsx";
import type { WeekControlProps } from "#/src/internal-day-picker.tsx";

type WeekControlOwnProps = {
  part: (name: "weekControl", given: () => WeekControlProps | undefined) => StyledPart;
  given: WeekControlProps | undefined;
  tabindex: number;
  onPick: () => void;
  onPoint: () => void;
  onKeyDown: (event: KeyboardEvent & { readonly currentTarget: HTMLButtonElement }) => void;
  children: JSX.Element;
};

export function WeekControl(props: WeekControlOwnProps): JSX.Element {
  const attributes = () => props.given && omit(props.given, "selected");
  const selected = () => Boolean(props.given?.selected);
  return (
    <button
      {...props.part("weekControl", attributes)}
      type="button"
      data-week-control=""
      disabled={props.given?.disabled}
      data-disabled={props.given?.disabled ? "" : undefined}
      data-selected={selected() ? "" : undefined}
      aria-pressed={selected() ? "true" : "false"}
      tabindex={props.tabindex}
      onClick={(event) => {
        callHandler(props.given?.onClick, event);
        props.onPick();
      }}
      onMouseEnter={(event) => {
        callHandler(props.given?.onMouseEnter, event);
        if (!props.given?.disabled) props.onPoint();
      }}
      onKeyDown={(event) => {
        callHandler(props.given?.onKeyDown, event);
        props.onKeyDown(event);
      }}
    >
      {props.children}
    </button>
  );
}
