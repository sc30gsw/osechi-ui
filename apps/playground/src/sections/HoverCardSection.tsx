import { Button, HoverCard, Link, Text } from "@osechi/core";
import { createSignal, For } from "solid-js";
import { refOf } from "#/src/ref-of.ts";
import { placeOnPage } from "#/src/section-order.ts";
import { createToggles, ToggleButtons } from "#/src/toggles.tsx";

const toggles = [
  "Opens on a tap",
  "With arrow",
  "Far from its target",
  "Disabled",
  "Stays at Escape",
  "Gives focus back",
  "Without roles",
] as const;

type Toggle = (typeof toggles)[number];

function PersonCard() {
  const [calls, setCalls] = createSignal<readonly string[]>([]);
  const said = (call: string) => () => setCalls((before) => [...before, call]);
  const [follows, setFollows] = createSignal(false);
  const { has, flip } = createToggles<Toggle>(["Opens on a tap"]);
  return (
    <div data-testid="hover-card-person" style={{ padding: "1rem 1rem 11rem" }}>
      <HoverCard
        position="bottom-start"
        width={260}
        interactive
        openDelay={50}
        closeDelay={200}
        events={{ touch: has("Opens on a tap"), focus: !has("Gives focus back") }}
        returnFocus={has("Gives focus back")}
        closeOnEscape={!has("Stays at Escape")}
        withRoles={!has("Without roles")}
        withArrow={has("With arrow")}
        offset={has("Far from its target") ? 40 : 8}
        disabled={has("Disabled")}
        portalProps={{ id: "hover-card-portal", reuseTargetNode: false }}
        onOpen={said("open")}
        onClose={said("close")}
        onDismiss={said("dismiss")}
      >
        <HoverCard.Target>
          <Button variant="default">Hana Sato</Button>
        </HoverCard.Target>
        <HoverCard.Dropdown data-testid="hover-card-person-dropdown">
          <Text fw={500}>Hana Sato</Text>
          <Text size="sm">Designs the calendar and the date pickers in Kyoto.</Text>
          <div
            style={{
              display: "flex",
              gap: "1rem",
              "align-items": "center",
              "margin-top": "0.75rem",
            }}
          >
            <Button size="sm" onClick={() => setFollows((before) => !before)}>
              {follows() ? "Unfollow" : "Follow"}
            </Button>
            <Link href="#hover-card">See her work</Link>
          </div>
        </HoverCard.Dropdown>
      </HoverCard>
      <p>
        Calls: <output data-testid="hover-card-person-calls">{calls().join(" ")}</output>
      </p>
      <ToggleButtons names={toggles} has={has} flip={flip} />
    </div>
  );
}

const dishes = [
  { name: "Kuromame", says: "Sweet black beans, for health." },
  { name: "Kazunoko", says: "Herring roe, for many children." },
  { name: "Tazukuri", says: "Candied sardines, for a good harvest." },
] as const;

function DishCards() {
  return (
    <div data-testid="hover-card-dishes" style={{ padding: "1rem 1rem 7rem" }}>
      <HoverCard.Group openDelay={300} closeDelay={150}>
        <For each={dishes}>
          {({ name, says }) => (
            <HoverCard role="tooltip" events={{ touch: true }} width={200} withinPortal={false}>
              <HoverCard.Target>
                <Button variant="subtle">{name}</Button>
              </HoverCard.Target>
              <HoverCard.Dropdown data-testid={`hover-card-${name}`}>{says}</HoverCard.Dropdown>
            </HoverCard>
          )}
        </For>
      </HoverCard.Group>
    </div>
  );
}

function OpenCard() {
  return (
    <div data-testid="hover-card-open" style={{ padding: "1rem 1rem 7rem" }}>
      <HoverCard
        role="tooltip"
        initiallyOpened
        clickOutsideCapture
        withinPortal={false}
        position="bottom-start"
      >
        <HoverCard.Target>
          {(target) => (
            <Link {...target} href="#hover-card">
              The box of four layers
            </Link>
          )}
        </HoverCard.Target>
        <HoverCard.Dropdown ref={refOf("HoverCardDropdown")} data-testid="hover-card-open-dropdown">
          Each layer holds dishes of one kind.
        </HoverCard.Dropdown>
      </HoverCard>
    </div>
  );
}

export function HoverCardSection() {
  return (
    <section id="hover-card" aria-label="HoverCard">
      <h2>HoverCard</h2>
      <PersonCard />
      <DishCards />
      <OpenCard />
    </section>
  );
}

placeOnPage(HoverCardSection, 208);
