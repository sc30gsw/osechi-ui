export const rootKinds = ["button", "a", "div", "custom"] as const;
export const renderedRootKinds = ["a", "button"] as const;
export const formTypes = ["button", "submit", "reset"] as const;

export type RootKind = (typeof rootKinds)[number];
export type RenderedRootKind = (typeof renderedRootKinds)[number];
export type GivenValue = string | number | boolean;

export type ButtonCase = {
  readonly component: RootKind;
  readonly renderRoot: RenderedRootKind | undefined;
  readonly disabled: boolean;
  readonly loading: boolean;
  readonly attributes: Readonly<Record<string, GivenValue>>;
};

export type ExpectedRoot = {
  readonly tag: string;
  readonly attributes: Readonly<Record<string, string>>;
};

export type Activation = "click" | "Enter" | "Space";

export type ExpectedActivation = {
  readonly clicks: number;
  readonly submits: number;
  readonly resets: number;
};

export const judgedAttributes = [
  "type",
  "disabled",
  "aria-disabled",
  "aria-busy",
  "aria-label",
  "aria-pressed",
  "data-disabled",
  "data-loading",
  "data-slot",
  "data-state",
  "href",
  "id",
  "role",
  "tabindex",
] as const;

const tagOfKind: Readonly<Record<RootKind, string>> = {
  button: "button",
  a: "a",
  div: "div",
  custom: "section",
};

function attributeNameOf(key: string): string {
  return key === "tabIndex" ? "tabindex" : key;
}

function attributeValueOf(value: GivenValue): string | undefined {
  if (value === false) return undefined;
  if (value === true) return "";
  return String(value);
}

function isNative({ component, renderRoot }: ButtonCase): boolean {
  return renderRoot === undefined && component === "button";
}

export function expectedRoot(given: ButtonCase): ExpectedRoot {
  const attributes: Record<string, string> = {};
  for (const [key, value] of Object.entries(given.attributes)) {
    const rendered = attributeValueOf(value);
    if (rendered !== undefined) attributes[attributeNameOf(key)] = rendered;
  }
  if (isNative(given)) attributes.type = attributes.type ?? "button";
  if (given.disabled) attributes.disabled = "";
  if (given.disabled || "data-disabled" in attributes) attributes["data-disabled"] = "";
  if (given.loading) {
    attributes["aria-disabled"] = "true";
    attributes["aria-busy"] = "true";
    attributes["data-loading"] = "";
  }
  return {
    tag: given.renderRoot ?? tagOfKind[given.component],
    attributes,
  };
}

function isNativelyDisabled({ tag, attributes }: ExpectedRoot): boolean {
  return tag === "button" && "disabled" in attributes;
}

export function expectedFocusable(root: ExpectedRoot): boolean {
  if (isNativelyDisabled(root)) return false;
  return (
    root.tag === "button" ||
    (root.tag === "a" && "href" in root.attributes) ||
    "tabindex" in root.attributes
  );
}

function formTypeOf({ attributes }: ExpectedRoot): string {
  const given = attributes.type?.toLowerCase();
  return formTypes.find((type) => type === given) ?? "submit";
}

function pressed(root: ExpectedRoot, activation: Activation): boolean {
  if (activation === "click") return !isNativelyDisabled(root);
  if (!expectedFocusable(root)) return false;
  if (root.tag === "button") return true;
  return activation === "Enter" && root.tag === "a" && "href" in root.attributes;
}

export function expectedActivation(
  given: ButtonCase,
  root: ExpectedRoot,
  activation: Activation,
  handlesClicks: boolean,
): ExpectedActivation {
  const reaches = pressed(root, activation) && !given.disabled && !given.loading;
  const formType = root.tag === "button" && reaches ? formTypeOf(root) : undefined;
  return {
    clicks: reaches && handlesClicks ? 1 : 0,
    submits: formType === "submit" ? 1 : 0,
    resets: formType === "reset" ? 1 : 0,
  };
}
