import { Breadcrumbs, Button, Link, Text } from "@osechi/core";
import { createMemo, createSignal, Errored, For, Loading, onCleanup, Show } from "solid-js";
import { pageHasParameter } from "#/src/page-parameter.ts";
import { lateFolders } from "#/src/sections/breadcrumbs-setups.ts";
import { placeOnPage } from "#/src/section-order.ts";

const loadMilliseconds = 20;
const millisecondsPastHydration = 6_000;

const parents = ["Home", "Library"] as const;

const loaded = <Value,>(value: Value, milliseconds = loadMilliseconds) =>
  createMemo(() => new Promise<Value>((arrive) => setTimeout(() => arrive(value), milliseconds)));

function LoadedParents() {
  const folders = loaded(parents);
  return <For each={folders()}>{(folder) => <Link href="#breadcrumbs-loaded">{folder}</Link>}</For>;
}

function LoadedPage(props: { readonly milliseconds?: number }) {
  const page = loaded("Data", props.milliseconds);
  return (
    <Show when={page()}>
      {(name) => (
        <Text span inherit aria-current="page">
          {name()}
        </Text>
      )}
    </Show>
  );
}

function LoadedNotice() {
  const isShown = loaded(false);
  return (
    <Show when={isShown()}>
      <span>Notice</span>
    </Show>
  );
}

function LoadedText(props: { readonly milliseconds?: number }) {
  const text = loaded("2026", props.milliseconds);
  return <>{text()}</>;
}

function LoadedTexts() {
  const texts = loaded(["2025", "2026"]);
  return <>{texts()}</>;
}

function LoadedLinkAndText() {
  const text = loaded("2026");
  return (
    <>
      <Link href="#breadcrumbs-loaded">Library</Link>
      {text()}
    </>
  );
}

function LateFolders() {
  const [path, setPath] = createSignal<readonly string[]>(["Home", "Library", "Data"]);
  return (
    <>
      <Breadcrumbs aria-label="Changed while others wait">
        <For each={path()}>{(folder) => <Link href="#breadcrumbs-loaded">{folder}</Link>}</For>
      </Breadcrumbs>
      <Button onClick={() => setPath(["Home", "Settings"])}>Open the settings</Button>
      <Breadcrumbs aria-label="A late text beside a button">
        <Errored fallback="Error">
          <button type="button">Home</button>
          <Loading>
            <LoadedText milliseconds={millisecondsPastHydration} />
          </Loading>
        </Errored>
        <button type="button">More</button>
      </Breadcrumbs>
      <Breadcrumbs aria-label="A late page without a fallback">
        <button type="button">Home</button>
        <Loading>
          <LoadedPage milliseconds={millisecondsPastHydration} />
        </Loading>
        <button type="button">More</button>
      </Breadcrumbs>
    </>
  );
}

function Pinned(props: { readonly onGone: () => void }) {
  onCleanup(() => props.onGone());
  return <span>Pinned</span>;
}

export function BreadcrumbsLoadedSection() {
  const [isPinned, setIsPinned] = createSignal(true);
  const kept = <span>Starred</span>;
  let gone = 0;
  const [removals, setRemovals] = createSignal(0);
  return (
    <section id="breadcrumbs-loaded" aria-label="Breadcrumbs of loaded data">
      <h2>Breadcrumbs of loaded data</h2>
      <Loading fallback={<p>Loading the path</p>}>
        <Breadcrumbs aria-label="Loaded whole">
          <LoadedParents />
          <LoadedPage />
        </Breadcrumbs>
      </Loading>
      <Breadcrumbs aria-label="Loaded inside">
        <Loading fallback={<span>Loading the notice</span>}>
          <LoadedNotice />
        </Loading>
        <Loading fallback={<span>Loading the folders</span>}>
          <LoadedParents />
        </Loading>
        <Loading fallback={<span>Loading the page</span>}>
          <LoadedPage />
        </Loading>
        <Loading fallback="Loading the year">
          <LoadedText />
        </Loading>
      </Breadcrumbs>
      <Breadcrumbs aria-label="Nothing before a text">
        <Loading>
          <LoadedNotice />
        </Loading>
        Home
      </Breadcrumbs>
      <Breadcrumbs aria-label="Nothing between a link and a text">
        <Link href="#breadcrumbs-loaded">Home</Link>
        <Loading>
          <LoadedNotice />
        </Loading>
        Data
      </Breadcrumbs>
      <Breadcrumbs aria-label="Texts before a button">
        <Loading>
          <LoadedTexts />
        </Loading>
        <button type="button">More</button>
      </Breadcrumbs>
      <Breadcrumbs aria-label="A link and a text before a button">
        <Loading>
          <LoadedLinkAndText />
        </Loading>
        <button type="button">More</button>
      </Breadcrumbs>
      <Breadcrumbs aria-label="Toggled">
        <Show when={isPinned()}>
          <Pinned onGone={() => (gone += 1)} />
        </Show>
        <Show when={isPinned()}>{kept}</Show>
        <span>Current</span>
      </Breadcrumbs>
      <Show when={pageHasParameter(lateFolders)}>
        <LateFolders />
      </Show>
      <Button onClick={() => setIsPinned((last) => !last)}>Toggle the pinned folder</Button>
      <Button onClick={() => setRemovals(gone)}>Count removals</Button>
      <output>{removals()}</output>
    </section>
  );
}

placeOnPage(BreadcrumbsLoadedSection, 48.5);
