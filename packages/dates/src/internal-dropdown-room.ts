import type { PopoverProps } from "@osechi/core";

type Middlewares = NonNullable<PopoverProps["middlewares"]>;
type Size = Extract<Middlewares["size"], object>;
type Room = Parameters<NonNullable<Size["apply"]>>[0];

const boundDropdown = (room: Room) => {
  const { style } = room.elements.floating;
  style.setProperty("max-width", `${room.availableWidth}px`);
  style.setProperty("max-height", `${room.availableHeight}px`);
};

export function withDropdownRoom(given: Middlewares | undefined): Middlewares {
  const size = given?.size;
  if (size === false) return given ?? {};
  const own: Size = typeof size === "object" ? size : {};
  const apply = own.apply ?? (size ? boundDropdown : undefined);
  return {
    ...given,
    size: {
      padding: 8,
      ...own,
      apply: (room) => {
        room.elements.floating.style.setProperty(
          "--dates-dropdown-room",
          `${room.availableHeight}px`,
        );
        apply?.(room);
      },
    },
  };
}
