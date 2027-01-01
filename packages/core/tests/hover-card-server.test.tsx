import { type JSX, renderToString } from "@solidjs/web";
import { expect, test } from "vite-plus/test";
import { HoverCard, type HoverCardProps, OsechiProvider } from "#/dist/index.js";

const rendered = (view: () => JSX.Element) =>
  renderToString(() => <OsechiProvider>{view()}</OsechiProvider>);

const card = (given: HoverCardProps = {}) =>
  rendered(() => (
    <HoverCard {...given}>
      <HoverCard.Target>{(target) => <button {...target}>Hana</button>}</HoverCard.Target>
      <HoverCard.Dropdown>Designs the calendar</HoverCard.Dropdown>
    </HoverCard>
  ));

test("the server writes the target with its ARIA attributes, and nothing of a closed card", () => {
  const html = card({ withinPortal: false });
  expect(html).toMatch(/<button(?=[^>]*aria-haspopup="dialog")[^>]*aria-expanded="false"/);
  expect(html).not.toContain("Designs the calendar");
});

test("the server writes a card that starts open in place, and nothing of one in a portal", () => {
  expect(card({ initiallyOpened: true, withinPortal: false })).toContain("Designs the calendar");
  expect(card({ initiallyOpened: true })).not.toContain("Designs the calendar");
});

test("a HoverCard.Group adds nothing to the page", () => {
  const button = () => <button>Hana</button>;
  expect(rendered(() => <HoverCard.Group openDelay={500}>{button()}</HoverCard.Group>)).toBe(
    rendered(button),
  );
});
