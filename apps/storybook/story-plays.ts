import { expect, fn, userEvent, waitFor, type within } from "storybook/test";
import type { AlikeGroup } from "#/every-value-judge.ts";

type Canvas = ReturnType<typeof within>;

type Clicked = { readonly onClick?: unknown };

export const subtleLikeTransparent: AlikeGroup<"subtle" | "transparent"> = {
  values: ["subtle", "transparent"],
  because: { kind: "design", reason: "subtle differs from transparent only while hovered" },
};

export function clickedOnceWith(name: string, attributes: Readonly<Record<string, string>>) {
  return async ({ args, canvas }: { readonly args: Clicked; readonly canvas: Canvas }) => {
    const button = canvas.getByRole("button", { name });
    for (const [attribute, value] of Object.entries(attributes)) {
      await expect(button).toHaveAttribute(attribute, value);
    }
    await userEvent.click(button);
    await expect(args.onClick).toHaveBeenCalledOnce();
  };
}

export function closedPanelDisplay(display: string) {
  return async ({ canvas }: { readonly canvas: Canvas }) => {
    const panel = canvas.getByText("Returns panel").parentElement;
    await expect(panel).toHaveAttribute("hidden");
    await expect(panel?.style.display).toBe(display);
  };
}

export function inANodeOfItsOwn(portaled: () => HTMLElement | null) {
  return {
    args: {
      reuseTargetNode: false,
      class: "first second",
      id: "story-own-node",
      style: "margin: 4px",
    },
    play: async () => {
      await waitFor(() => expect(portaled()).not.toBeNull());
      const node = portaled()?.parentElement;
      await expect(node).not.toHaveAttribute("data-osechi-shared-portal-node");
      await expect(node).toHaveAttribute("id", "story-own-node");
      await expect(node).toHaveClass("first", "second");
      await expect(node?.style.margin).toBe("4px");
    },
  } as const;
}

export function givingRefTheNode(portaled: () => HTMLElement | null) {
  return {
    args: { reuseTargetNode: false, ref: fn() },
    play: async ({ args }: { readonly args: { readonly ref?: unknown } }) => {
      await waitFor(() => expect(args.ref).toHaveBeenCalledOnce());
      await expect(args.ref).toHaveBeenCalledWith(portaled()?.parentElement);
    },
  } as const;
}

function computedIn(element: HTMLElement, property: string, value: string): string {
  const probe = document.createElement("span");
  probe.style.borderStyle = "solid";
  probe.style.setProperty(property, value);
  element.append(probe);
  const computed = getComputedStyle(probe).getPropertyValue(property);
  probe.remove();
  return computed;
}

export async function expectLook(
  element: HTMLElement,
  look: Readonly<Record<string, string>>,
): Promise<void> {
  for (const [property, value] of Object.entries(look)) {
    const wanted = computedIn(element, property, value);
    await waitFor(() =>
      expect(getComputedStyle(element).getPropertyValue(property), property).toBe(wanted),
    );
  }
}
