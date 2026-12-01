import type { Key } from "../../../../formal/tabs/roving-list.ts";

export type Way = "up" | "down" | "left" | "right";

export type Room = Record<Way, boolean>;

export function wayOfTheKey(key: Key): Way | null {
  if (key === "ArrowUp" || key === "Home") return "up";
  if (key === "ArrowDown" || key === "End") return "down";
  if (key === "ArrowLeft") return "left";
  if (key === "ArrowRight") return "right";
  return null;
}

export function scrollTheKeyStarts(key: Key, prevented: boolean, room: Room): Way | null {
  const way = wayOfTheKey(key);
  if (prevented || way === null) return null;
  return room[way] ? way : null;
}
