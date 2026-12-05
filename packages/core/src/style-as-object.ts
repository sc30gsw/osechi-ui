import { isServer, type JSX } from "@solidjs/web";

function declarationsOf(style: string): string[] {
  const declarations: string[] = [];
  let depth = 0;
  let quote = "";
  let start = 0;
  for (let index = 0; index < style.length; index += 1) {
    const character = style.charAt(index);
    if (quote !== "") {
      if (character === quote) quote = "";
    } else if (character === '"' || character === "'") quote = character;
    else if (character === "(") depth += 1;
    else if (character === ")") depth -= 1;
    else if (character === ";" && depth === 0) {
      declarations.push(style.slice(start, index));
      start = index + 1;
    }
  }
  declarations.push(style.slice(start));
  return declarations;
}

export function styleAsObject(
  style: JSX.CSSProperties | string | undefined,
): JSX.CSSProperties | string | undefined {
  if (isServer) return style;
  if (style === undefined) return {};
  if (typeof style !== "string") return style;
  return Object.fromEntries(
    declarationsOf(style).flatMap((declaration): [string, string][] => {
      const colon = declaration.indexOf(":");
      const property = declaration.slice(0, colon).trim();
      return colon < 1 || property === "" ? [] : [[property, declaration.slice(colon + 1).trim()]];
    }),
  );
}
