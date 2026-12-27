export type NavLinkPress = "click" | "space";

type NavLinkPressed = {
  readonly nested: boolean;
  readonly button: boolean;
  readonly disabled: boolean;
  readonly prevented: boolean;
};

type NavLinkOutcome = {
  readonly prevents: boolean;
  readonly toggles: boolean;
};

export function hearsTheClick(disabled: boolean): boolean {
  return !disabled;
}

export function navLinkOutcome(
  press: NavLinkPress,
  { nested, button, disabled, prevented }: NavLinkPressed,
): NavLinkOutcome {
  const toggles = nested && !disabled && !prevented && (press === "click" || !button);
  return { prevents: press === "click" ? nested || disabled : toggles, toggles };
}
