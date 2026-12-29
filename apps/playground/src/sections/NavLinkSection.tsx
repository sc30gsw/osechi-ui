import { Badge, NavLink } from "@osechi/core";
import { createSignal } from "solid-js";
import { refOf } from "#/src/ref-of.ts";
import { placeOnPage } from "#/src/section-order.ts";
import { createToggles, ToggleButtons } from "#/src/toggles.tsx";

const toggles = [
  "Filled",
  "Rail",
  "Red",
  "White text",
  "Large",
  "Square",
  "One line",
  "Guideline",
  "No indent",
  "Still chevron",
  "Disabled",
] as const;

type Toggle = (typeof toggles)[number];

const bento = "Bento boxes for the office, with rice, fish and pickles";

export function NavLinkSection() {
  const { has, flip } = createToggles<Toggle>([]);
  const [page, setPage] = createSignal("monthly");
  const [opened, setOpened] = createSignal(false);
  const [clicks, setClicks] = createSignal(0);
  const [heard, setHeard] = createSignal(0);
  const look = () => ({
    variant: has("Rail") ? ("rail" as const) : has("Filled") ? ("filled" as const) : undefined,
    color: has("Red") ? ("red" as const) : undefined,
    size: has("Large") ? ("xl" as const) : undefined,
    radius: has("Square") ? 0 : undefined,
  });
  const link = (name: string, label: string) => (
    <NavLink
      href={`#${name}`}
      label={label}
      active={page() === name}
      aria-current={page() === name ? "page" : undefined}
      autoContrast={has("White text") ? false : undefined}
      onClick={(event: MouseEvent) => {
        event.preventDefault();
        setPage(name);
      }}
      {...look()}
    />
  );
  return (
    <section id="nav-link" aria-label="NavLink">
      <h2>NavLink</h2>
      <nav
        aria-label="Kitchen"
        style={{ width: "20rem", "max-width": "100%" }}
        onClick={() => setHeard((count) => count + 1)}
      >
        <NavLink
          ref={refOf("NavLink")}
          label="Reports"
          description="Sales and stock"
          leftSection={<span aria-hidden="true">R</span>}
          defaultOpened
          childrenOffset={has("No indent") ? 0 : undefined}
          disabled={has("Disabled")}
          disableRightSectionRotation={has("Still chevron")}
          noWrap={has("One line")}
          withGuideline={has("Guideline")}
          onClick={() => setClicks((count) => count + 1)}
          {...look()}
        >
          {link("monthly", "Monthly")}
          {link("yearly", "Yearly")}
        </NavLink>
        <NavLink
          label="Orders"
          href="#orders"
          opened={opened()}
          onChange={(next) => setOpened(next)}
          keepMounted={false}
          rightSection={<Badge size="sm">3</Badge>}
          {...look()}
        >
          {link("today", "Today")}
        </NavLink>
        <NavLink href="#bento" label={bento} noWrap={has("One line")} {...look()} />
        <NavLink href="#archive" label="Shipped" disabled {...look()} />
      </nav>
      <p>
        Orders are {opened() ? "open" : "closed"}, and Reports heard {clicks()} clicks. The menu
        heard {heard()} clicks.
      </p>
      <ToggleButtons names={toggles} has={has} flip={flip} />
    </section>
  );
}

placeOnPage(NavLinkSection, 47);
