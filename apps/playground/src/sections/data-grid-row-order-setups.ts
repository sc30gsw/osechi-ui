export const dataGridRowOrderId = "grid-of-rows-by-hand";

export const dataGridRowOrderNames = {
  handle: "Drag to reorder",
  songs: "Songs to play",
} as const;

export type Song = { readonly id: string; readonly title: string; readonly minutes: string };

export const songs: readonly Song[] = [
  { id: "harbour", title: "Harbour lights", minutes: "3:12" },
  { id: "paper", title: "Paper boats", minutes: "2:48" },
  { id: "north", title: "North by ferry", minutes: "4:05" },
  { id: "lantern", title: "Lantern street", minutes: "3:37" },
  { id: "tide", title: "Slow tide", minutes: "5:20" },
];
