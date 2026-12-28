import { Box, List } from "@osechi/core";
import { refOf } from "#/src/ref-of.ts";
import { placeOnPage } from "#/src/section-order.ts";
import { createToggles, ToggleButtons } from "#/src/toggles.tsx";

const toggles = [
  "Numbered",
  "From five",
  "Count down",
  "Roman",
  "Icons",
  "Own icon",
  "One line high",
  "Space",
  "Large",
  "Further in",
  "Seeds sown",
] as const;

type Toggle = (typeof toggles)[number];

function Dot(props: { color: string; sign: string }) {
  return (
    <Box
      aria-hidden="true"
      bg={props.color}
      bdrs="50%"
      c="white"
      fz={14}
      h={24}
      lh="24px"
      ta="center"
      w={24}
    >
      {props.sign}
    </Box>
  );
}

const done = () => <Dot color="#115e59" sign="✓" />;

export function ListSection() {
  const { has, flip } = createToggles<Toggle>([]);
  return (
    <section id="list" aria-label="List">
      <h2>List</h2>
      <List
        ref={refOf("List")}
        data-testid="list-live"
        type={has("Numbered") ? "ordered" : "unordered"}
        start={has("From five") ? 5 : undefined}
        reversed={has("Count down")}
        listStyleType={has("Roman") ? "lower-roman" : undefined}
        icon={has("Icons") ? done : undefined}
        center={has("One line high")}
        spacing={has("Space") ? "md" : undefined}
        size={has("Large") ? "xl" : undefined}
        mb="lg"
      >
        <List.Item ref={refOf("ListItem")} data-testid="list-first">
          Fill the tray with soil
        </List.Item>
        <List.Item data-testid="list-second">
          Sow the seeds
          <List data-testid="list-inner" withPadding={has("Further in")}>
            <List.Item>Basil in the first row</List.Item>
            <List.Item>Mint in the second</List.Item>
          </List>
        </List.Item>
        <List.Item
          data-testid="list-third"
          icon={has("Own icon") ? <Dot color="#92400e" sign="…" /> : undefined}
        >
          Wait for the first leaves
        </List.Item>
      </List>
      <List data-testid="list-served" icon={done} spacing="xs" mb="lg">
        <List.Item>Fill the tray with soil</List.Item>
        <List.Item icon={has("Seeds sown") ? undefined : <Dot color="#92400e" sign="…" />}>
          Sow the seeds
        </List.Item>
        <List.Item icon="→">Water them twice a day</List.Item>
      </List>
      <ToggleButtons names={toggles} has={has} flip={flip} />
    </section>
  );
}

placeOnPage(ListSection, 67);
