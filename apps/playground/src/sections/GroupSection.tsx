import { Box, Button, Group } from "@osechi/core";
import { For } from "solid-js";
import { refOf } from "#/src/ref-of.ts";
import { placeOnPage } from "#/src/section-order.ts";
import { createToggles, ToggleButtons } from "#/src/toggles.tsx";
import { balanceToggles, topicsToBalance } from "#/src/sections/balanced-rows.ts";
import { groupSectionId } from "#/src/sections/group-setups.ts";

export function GroupSection() {
  const { has, flip } = createToggles<(typeof balanceToggles)[number]>([]);
  return (
    <Box component="section" id={groupSectionId} aria-label="Group">
      <Group ref={refOf("Group")}>
        <Button>First in the group</Button>
        <Button>Second in the group</Button>
        <Button>Third in the group</Button>
      </Group>
      <Group grow mt="md">
        <Button>Grows</Button>
        <Button>Grows too</Button>
        <Button>Grows as well</Button>
      </Group>
      <Group grow preventGrowOverflow={false} mt="md">
        <Button>A label wide enough to take more than its share of the row</Button>
        <Button>Short</Button>
      </Group>
      <Group role="group" aria-label="Padded children" gap={0} w={360} mt="md">
        <Box px="xl">First, a label wider than half</Box>
        <Box px="xl">Second, a label wider than half</Box>
      </Group>
      <Group role="group" aria-label="Padded children that grow" grow gap={0} w={360} mt="md">
        <Box px="xl">First, a label wider than half</Box>
        <Box px="xl">Second, a label wider than half</Box>
      </Group>
      <Group role="group" aria-label='Children that grow with gap="8"' grow gap="8" w={360} mt="md">
        <Box px="xl">First, a label wider than half</Box>
        <Box px="xl">Second, a label wider than half</Box>
      </Group>
      <Group role="group" aria-label="Justify from the prop" justify="center" w={360} mt="md">
        <Button>From the prop</Button>
      </Group>
      <Group
        role="group"
        aria-label="Justify from the variable"
        justify="center"
        vars={() => ({ root: { "--group-justify": "flex-end" } })}
        w={360}
        mt="md"
      >
        <Button>From the variable</Button>
      </Group>
      <Group
        role="group"
        aria-label="Topics"
        wrap={has("Balance the rows") ? "balance" : "wrap"}
        w={480}
        my="md"
      >
        <For each={topicsToBalance}>{(topic) => <Button>{topic}</Button>}</For>
      </Group>
      <ToggleButtons names={balanceToggles} has={has} flip={flip} />
    </Box>
  );
}

placeOnPage(GroupSection, 260);
