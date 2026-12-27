export const layerDetailsSectionId = "details-of-the-layers";

export const layerNames = {
  save: "Save the order",
  done: "The order is saved",
  overlay: "The cover of the order",
  shade: "The shade of the picture",
  tag: "New",
  trap: "Two answers",
  named: "Name the trapped element",
  quote: "A line from the right",
  portal: "layer-details-note",
  note: "A note in a node of its own",
  fade: "The slow note",
} as const;

export const layerDetails = [
  "Lift the cover",
  "Lift the shade over the tag",
  "Show the slow note",
  "Take the slow note off the page",
  "Trap the focus",
  "Show the note",
] as const;
