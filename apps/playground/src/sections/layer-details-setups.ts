export const layerDetailsSectionId = "details-of-the-layers";

export const layerNames = {
  save: "Save the order",
  finish: "Finish the save",
  overlay: "The cover of the order",
  stamp: "Unpaid",
  shade: "The shade of the picture",
  tag: "New",
  trap: "Two answers",
  yes: "Yes, let go",
  no: "No, let go",
  held: "The trap holds",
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
