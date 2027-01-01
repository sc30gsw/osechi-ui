import { merge } from "solid-js";
import type { PopoverProps } from "@osechi/core";

type Middlewares = NonNullable<PopoverProps["middlewares"]>;
type Size = Extract<Middlewares["size"], object>;
type Room = Parameters<NonNullable<Size["apply"]>>[0];

const boundDropdown = (room: Room) => {
  room.elements.floating.style.setProperty("max-width", `${room.availableWidth}px`);
  room.elements.floating.style.setProperty("max-height", `${room.availableHeight}px`);
};

function sizeWithRoom(given: Middlewares["size"]): Size {
  return merge({ padding: 8 }, typeof given === "object" ? given : {}, {
    apply: (room: Room) => {
      room.elements.floating.style.setProperty(
        "--dates-dropdown-room",
        `${room.availableHeight}px`,
      );
      if (typeof given === "object" && given.apply) given.apply(room);
      else if (given) boundDropdown(room);
    },
  });
}

export function withDropdownRoom(given: Middlewares | undefined): Middlewares {
  if (given?.size === false) return given;
  return merge(given ?? {}, { size: sizeWithRoom(given?.size) });
}
