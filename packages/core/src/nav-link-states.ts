export type NavLinkPress = "click" | "space";

type NavLinkPressed = {
  readonly nested: boolean;
  readonly button: boolean;
  readonly disabled: boolean;
  readonly prevented: boolean;
  readonly repeated: boolean;
};

type NavLinkOutcome = {
  readonly hears: boolean;
  readonly prevents: boolean;
  readonly toggles: boolean;
};

export function navLinkOutcome(
  press: NavLinkPress,
  { nested, button, disabled, prevented, repeated }: NavLinkPressed,
): NavLinkOutcome {
  const isClick = press === "click";
  const takes = nested && !disabled && !prevented && (isClick || !button);
  return {
    hears: !isClick || !disabled,
    prevents: isClick ? nested || disabled : takes,
    toggles: takes && !repeated,
  };
}
