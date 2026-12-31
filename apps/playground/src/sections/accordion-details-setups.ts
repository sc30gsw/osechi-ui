export const accordionDetailsSectionId = "details-of-an-accordion";

export const accordionDetailsNames = {
  icon: "A clock",
  delivery: "Delivery",
  returns: "Sending it back",
  gifts: "Gift wrapping",
} as const;

export const accordionOutsideId = "accordion-from-outside";

export const accordionOutsideItems = ["Rooms", "Meals", "Trains"] as const;

export const accordionCommands = ["Open every item", "Close every item", "Toggle Meals"] as const;

export const accordionDetails = [
  "Enlarge the chevrons",
  "Give the chevrons more room",
  "Hold the chevrons still",
  "Square the corners",
  "Hide the kept panels with display none",
] as const;
