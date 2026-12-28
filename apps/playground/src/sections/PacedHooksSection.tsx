import {
  createDebouncedCallback,
  createDebouncedEffect,
  createDebouncedState,
  createDebouncedValue,
  createThrottledCallback,
  createThrottledEffect,
  createThrottledState,
  createThrottledValue,
} from "@osechi/primitives";
import type { JSX } from "@solidjs/web";
import { createSignal } from "solid-js";
import { placeOnPage } from "#/src/section-order.ts";

const wait = 2_000;

function Switch(props: { label: string; on: boolean; turn: (on: boolean) => void }) {
  return (
    <label>
      <input
        type="checkbox"
        checked={props.on}
        onChange={(event) => props.turn(event.currentTarget.checked)}
      />
      {props.label}
    </label>
  );
}

function Shown(props: { label: string; id: string; children: JSX.Element }) {
  return (
    <p>
      {props.label}: <output data-testid={`paced-${props.id}`}>{props.children}</output>
    </p>
  );
}

function DraftThatSavesItself() {
  const [leading, setLeading] = createSignal(false);
  const [limited, setLimited] = createSignal(false);
  const [saved, setSaved] = createSignal<string[]>([]);
  const save = createDebouncedCallback((text: string) => setSaved((texts) => [...texts, text]), {
    delay: wait,
    leading,
    maxWait: () => (limited() ? wait * 2 : undefined),
  });
  return (
    <div role="group" aria-label="createDebouncedCallback">
      <Switch label="leading" on={leading()} turn={setLeading} />
      <Switch label="maxWait" on={limited()} turn={setLimited} />
      <label>
        Draft <input onInput={(event) => save(event.currentTarget.value)} />
      </label>
      <button type="button" onClick={save.flush}>
        Save now
      </button>
      <button type="button" onClick={save.cancel}>
        Drop the change
      </button>
      <Shown label="Waits to be saved" id="pending">
        {save.isPending() ? "yes" : "no"}
      </Shown>
      <Shown label="Saved" id="saved">
        {saved().join(", ") || "nothing"}
      </Shown>
    </div>
  );
}

function SearchThatFollowsAField() {
  const [leading, setLeading] = createSignal(false);
  const [text, setText] = createSignal("");
  const [query, , { flush }] = createDebouncedValue(text, wait, { leading });
  return (
    <div role="group" aria-label="createDebouncedValue">
      <Switch label="leading" on={leading()} turn={setLeading} />
      <label>
        Search <input onInput={(event) => setText(event.currentTarget.value)} />
      </label>
      <button type="button" onClick={flush}>
        Search now
      </button>
      <Shown label="Typed" id="typed">
        {text() || "nothing"}
      </Shown>
      <Shown label="Searched" id="searched">
        {query() || "nothing"}
      </Shown>
    </div>
  );
}

function NameSetOnceTypingStops() {
  const [name, setName] = createDebouncedState("nobody", wait);
  return (
    <div role="group" aria-label="createDebouncedState">
      <label>
        Name <input onInput={(event) => setName(event.currentTarget.value)} />
      </label>
      <Shown label="Hello" id="name">
        {name()}
      </Shown>
    </div>
  );
}

function PressesThatRunOnceInAWait() {
  const [presses, setPresses] = createSignal(0);
  const [heard, setHeard] = createSignal<number[]>([]);
  const report = createThrottledCallback(
    (press: number) => setHeard((all) => [...all, press]),
    wait,
  );
  return (
    <div role="group" aria-label="createThrottledCallback">
      <button
        type="button"
        onClick={() => {
          const press = presses() + 1;
          setPresses(press);
          report(press);
        }}
      >
        Report
      </button>
      <Shown label="Presses" id="presses">
        {presses()}
      </Shown>
      <Shown label="Presses reported" id="reported">
        {heard().join(", ") || "none"}
      </Shown>
    </div>
  );
}

function VolumeThatIsSentNowAndThen() {
  const [volume, setVolume] = createSignal(0);
  const sent = createThrottledValue(volume, wait);
  return (
    <div role="group" aria-label="createThrottledValue">
      <button type="button" onClick={() => setVolume((level) => level + 10)}>
        Louder
      </button>
      <Shown label="Volume" id="volume">
        {volume()}
      </Shown>
      <Shown label="Volume sent" id="sent">
        {sent()}
      </Shown>
    </div>
  );
}

function CountThatShowsNowAndThen() {
  const [count, setCount] = createThrottledState(0, wait);
  return (
    <div role="group" aria-label="createThrottledState">
      <button type="button" onClick={() => setCount((shown) => shown + 1)}>
        Add 1
      </button>
      <button type="button" onClick={() => setCount(100)}>
        Set to 100
      </button>
      <Shown label="Value" id="count">
        {count()}
      </Shown>
    </div>
  );
}

function ResultsThatOpenOnceTypingStops() {
  const [topic, setTopic] = createSignal("");
  const [told, setTold] = createSignal<string[]>([]);
  createDebouncedEffect(
    topic,
    (name) => {
      if (name === "") return;
      setTold((all) => [...all, `opened ${name}`]);
      return () => setTold((all) => [...all, `closed ${name}`]);
    },
    wait,
  );
  return (
    <div role="group" aria-label="createDebouncedEffect">
      <label>
        Topic <input onInput={(event) => setTopic(event.currentTarget.value)} />
      </label>
      <Shown label="What the effect did" id="topics">
        {told().join(", ") || "nothing"}
      </Shown>
    </div>
  );
}

function PagesThatAreReportedNowAndThen() {
  const [page, setPage] = createSignal(1);
  const [told, setTold] = createSignal<string[]>([]);
  createThrottledEffect(
    page,
    (now) => {
      setTold((all) => [...all, `opened ${now}`]);
      return () => setTold((all) => [...all, `closed ${now}`]);
    },
    wait,
  );
  return (
    <div role="group" aria-label="createThrottledEffect">
      <button type="button" onClick={() => setPage((now) => now + 1)}>
        Turn the page
      </button>
      <Shown label="Page" id="page">
        {page()}
      </Shown>
      <Shown label="What the effect did" id="pages">
        {told().join(", ") || "nothing"}
      </Shown>
    </div>
  );
}

export function PacedHooksSection() {
  return (
    <section id="paced-hooks" aria-labelledby="paced-hooks-heading">
      <h2 id="paced-hooks-heading">Debounced and throttled hooks</h2>
      <DraftThatSavesItself />
      <SearchThatFollowsAField />
      <NameSetOnceTypingStops />
      <ResultsThatOpenOnceTypingStops />
      <PressesThatRunOnceInAWait />
      <VolumeThatIsSentNowAndThen />
      <CountThatShowsNowAndThen />
      <PagesThatAreReportedNowAndThen />
    </section>
  );
}

placeOnPage(PacedHooksSection, 410);
