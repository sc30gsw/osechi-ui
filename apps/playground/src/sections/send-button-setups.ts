import type { SendButtonProps } from "@osechi/animated";

export const sendButtonSectionId = "button-that-sends";

export const sendButtonTexts = {
  label: "Send message",
  pending: "Sending message",
  done: "Sent",
  failed: "Could not send",
  form: "Sign up",
} as const;

type Setup = Partial<
  Pick<
    SendButtonProps,
    | "autoContrast"
    | "color"
    | "disabled"
    | "fullWidth"
    | "gradient"
    | "icon"
    | "loaderProps"
    | "radius"
    | "resetAfter"
    | "size"
    | "variant"
  >
>;

export const sendButtonSetups = {
  "Stay sent": { resetAfter: Infinity },
  "Star for an icon": { icon: () => "★" },
  "Light look": { variant: "light" },
  Gradient: { variant: "gradient", gradient: { from: "indigo", to: "cyan", deg: 90 } },
  "Yellow, text by contrast": { color: "yellow", autoContrast: true },
  "Dots for less motion": { loaderProps: { type: "dots" } },
  Large: { size: "lg" },
  Square: { radius: 0 },
  "Full width": { fullWidth: true },
  Disabled: { disabled: true },
} as const satisfies Readonly<Record<string, Setup>>;
