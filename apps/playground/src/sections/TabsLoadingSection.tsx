import { createMemo, createSignal, isPending, Loading, Show } from "solid-js";
import { Box, Button, Tabs } from "@osechi/core";
import { placeOnPage } from "#/src/section-order.ts";

const loadMilliseconds = 8000;

function loadPeople(count: number): Promise<string> {
  const loaded = `${count} people`;
  return count === 2
    ? Promise.resolve(loaded)
    : new Promise((done) => setTimeout(() => done(loaded), loadMilliseconds));
}

function People(props: { count: number }) {
  const text = createMemo(() => loadPeople(props.count));
  return <p>{text()}</p>;
}

export function TabsLoadingSection() {
  const [hasDates, setHasDates] = createSignal(false);
  const [count, setCount] = createSignal(2);

  const addDates = async () => {
    setHasDates(true);
    await Promise.resolve();
    setCount((people) => people + 1);
  };

  return (
    <Box component="section" id="tabs-loading" aria-label="Tabs that load">
      <h2>Tabs that load</h2>
      <Button loading={isPending(count)} onClick={addDates}>
        Add dates and reload
      </Button>
      <Tabs defaultValue="people" id="team">
        <Tabs.List aria-label="Team">
          <Tabs.Tab value="people">People</Tabs.Tab>
          <Tabs.Tab value="plan">Plan</Tabs.Tab>
          <Show when={hasDates()}>
            <Tabs.Tab value="dates">Dates</Tabs.Tab>
          </Show>
        </Tabs.List>
        <Tabs.Panel value="people">
          <Loading fallback={<p>Loading</p>}>
            <People count={count()} />
          </Loading>
        </Tabs.Panel>
        <Tabs.Panel value="plan">Ship in March</Tabs.Panel>
        <Show when={hasDates()}>
          <Tabs.Panel value="dates">Review on Friday</Tabs.Panel>
        </Show>
      </Tabs>
    </Box>
  );
}

placeOnPage(TabsLoadingSection, 322);
