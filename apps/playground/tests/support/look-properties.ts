const sides = ["top", "right", "bottom", "left"];
const corners = ["top-left", "top-right", "bottom-right", "bottom-left"];

export const lookProperties = [
  "background-color",
  "color",
  ...sides.flatMap((side) => ["width", "style", "color"].map((part) => `border-${side}-${part}`)),
  ...corners.map((corner) => `border-${corner}-radius`),
  "height",
  ...sides.map((side) => `padding-${side}`),
];
