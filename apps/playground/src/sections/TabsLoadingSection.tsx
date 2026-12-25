import { createMemo, createSignal, isPending, Loading, Show } from "solid-js";
import { Box, Button, Tabs } from "@osechi/core";
import { placeOnPage } from "#/src/section-order.ts";

const loadMilliseconds = 8000;

function loadMembers(count: number): Promise<string> {
  const loaded = `${count} members`;
  return count === 2
    ? Promise.resolve(loaded)
    : new Promise((done) => setTimeout(() => done(loaded), loadMilliseconds));
}

function Members(props: { count: number }) {
  const text = createMemo(() => loadMembers(props.count));
  return <p>{text()}</p>;
}

export function TabsLoadingSection() {
  const [hasNotes, setHasNotes] = createSignal(false);
  const [count, setCount] = createSignal(2);

  const addNotes = async () => {
    setHasNotes(true);
    await Promise.resolve();
    setCount((members) => members + 1);
  };

  return (
    <Box component="section" id="tabs-loading" aria-label="Tabs that load">
      <h2>Tabs that load</h2>
      <Button loading={isPending(count)} onClick={addNotes}>
        Add notes and reload
      </Button>
      <Tabs defaultValue="members" id="team">
        <Tabs.List aria-label="Team">
          <Tabs.Tab value="members">Members</Tabs.Tab>
          <Tabs.Tab value="plan">Plan</Tabs.Tab>
          <Show when={hasNotes()}>
            <Tabs.Tab value="notes">Notes</Tabs.Tab>
          </Show>
        </Tabs.List>
        <Tabs.Panel value="members">
          <Loading fallback={<p>Loading</p>}>
            <Members count={count()} />
          </Loading>
        </Tabs.Panel>
        <Tabs.Panel value="plan">Ship in March</Tabs.Panel>
        <Show when={hasNotes()}>
          <Tabs.Panel value="notes">Ask about the date</Tabs.Panel>
        </Show>
      </Tabs>
    </Box>
  );
}

placeOnPage(TabsLoadingSection, 322);
