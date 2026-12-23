export const modalsManagerSection = "Modals manager";

export const modalsManagerId = "modals-manager-section";

export const portalId = `${modalsManagerId}-portal`;

export const openers = {
  content: "Open a message",
  confirm: "Delete the file",
  nested: "Delete, and ask twice",
  registered: "Open a registered modal",
  updating: "Open and update",
  outside: "Open from outside",
} as const;

export const settings = ["Centered", "Stay open on confirm"] as const;

export type Setting = (typeof settings)[number];

export const headings = {
  content: "Saved",
  confirm: "Delete this file?",
  again: "Are you really sure?",
  registered: "Greeting",
  waiting: "Working",
  done: "Done",
  outside: "Opened by a function",
} as const;

export const answers = { confirm: "Delete", cancel: "Keep it" } as const;

export const inside = {
  another: "Open another",
  greet: "Greet Ren instead",
  finish: "Finish the work",
  closeAll: "Close all",
} as const;

export const nothingYet = "nothing yet";
