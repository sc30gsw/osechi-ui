export const modalStackSection = "Modal stack";

export const modalLabels = {
  account: "Account",
  settings: "Settings",
  confirm: "Confirm",
} as const;

export const stackedModals = [
  { id: "account", label: modalLabels.account },
  { id: "settings", label: modalLabels.settings },
  { id: "confirm", label: modalLabels.confirm },
] as const;

export const modalStackNames = {
  link: "Modal stack",
  opened: "Open Modals",
  order: "Opened in order",
  closeAll: "Close all",
  stacked: "Stack the Modals",
  shallow: "Keep one card in sight",
  cardless: "Hide the covered Modals",
  none: "No Modal",
};

export const modalStackValues = {
  href: "#modal-stack",
  portalClass: "modal-stack-portal",
} as const;

export function portalIdOf(id: string): string {
  return `${id}-stack-portal`;
}

export function openerName(label: string): string {
  return `Open ${label}`;
}

export function closerName(label: string): string {
  return `Close ${label}`;
}
