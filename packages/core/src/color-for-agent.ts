import { untrack } from "solid-js";
import { agentRef } from "#/src/agent-fields.ts";
import { readColor } from "#/src/color-values.ts";
import type { PickedColor } from "#/src/picked-color.ts";

export function colorForAgent(
  picked: Pick<PickedColor, "change" | "textOf" | "value">,
  onChangeEnd: (text: string) => void,
) {
  const textOfAsked = (text: string) => {
    const color = readColor(text);
    return color === undefined ? undefined : picked.textOf(color);
  };
  return agentRef("entry", {
    component: "slider",
    value: () => picked.textOf({}),
    isOff: () => false,
    reads: (text) => untrack(() => textOfAsked(text)) ?? null,
    enter: (text) =>
      untrack(() => {
        const color = readColor(text);
        if (color === undefined) return false;
        const asked = picked.textOf(color);
        const isHeld = readColor(picked.value()) !== undefined && asked === picked.textOf({});
        if (isHeld) return true;
        picked.change(color);
        onChangeEnd(asked);
        return true;
      }),
  });
}
