import { expect } from "vite-plus/test";
import { computed, radiusLengths } from "#/spec/fixtures.ts";
import type { ComponentName, Rendered } from "#/spec/format.ts";
import type { MemberEntry } from "#/spec/system-props.ts";

export const sizes = { xs: "14px", sm: "16px", md: "20px", lg: "24px", xl: "30px" } as const;

export const inTheNextTask = () => new Promise((resolve) => setTimeout(resolve));

export async function press(element: HTMLElement) {
  element.click();
  await inTheNextTask();
}

export const entryOf =
  (component: ComponentName, member: "Group" | "Card" | "Indicator") =>
  (name: string, body: Omit<MemberEntry, "id" | "about" | "status">): MemberEntry => ({
    about: "every part",
    status: "holds",
    id: `${component}.${member.toLowerCase()}.${name}`,
    ...body,
    says: `${component}.${member}: ${body.says}`,
  });

export function radiusRounds(element: HTMLElement, update: Rendered["update"]) {
  const corner = () => computed(element, "border-top-left-radius");
  for (const [radius, length] of Object.entries(radiusLengths)) {
    update({ radius });
    expect(corner(), radius).toBe(length);
  }
  update({ radius: 5 });
  expect(corner(), "a number").toBe("5px");
}
