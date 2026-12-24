import * as primitives from "@osechi/primitives";
import { createEffect, createSignal, createUniqueId, Show, untrack } from "solid-js";
import {
  type Primitive,
  serialized,
  serverCases,
  startCase,
} from "../../../../packages/primitives/fixtures/server-cases";
import { placeOnPage } from "#/src/section-order.ts";

function HydrationProbe(props: { after: string; reading?: () => string }) {
  const id = createUniqueId();
  return (
    <output
      data-hydration-probe={id}
      data-after={props.after}
      ref={(element) => {
        element.setAttribute("data-hydrated-as", id);
        if (props.reading)
          element.setAttribute("data-read-while-hydrating", untrack(props.reading));
      }}
    />
  );
}

const commandsCalledFrom = "data-commands-called-from";

function calledFrom(caller: string, run: () => void): void {
  document.documentElement.setAttribute(commandsCalledFrom, caller);
  run();
  document.documentElement.removeAttribute(commandsCalledFrom);
}

function CaseProbe(props: { name: Primitive }) {
  const [calls, setCalls] = createSignal<string[]>([]);
  const callbacks = { taken: false };
  const browserCommands: { run: () => void } = { run: () => undefined };
  if (serverCases[props.name].has.browserCommands) {
    createEffect(
      () => undefined,
      () => calledFrom("an effect created before the primitive", browserCommands.run),
    );
  }
  const started = startCase(props.name, primitives, (name) => {
    callbacks.taken = true;
    return () => setCalls((seen) => [...seen, name]);
  });
  const value = started.value;
  const read = value ? () => serialized(value.read()) : undefined;
  const runBrowserCommands = started.browserCommands;
  if (runBrowserCommands) {
    browserCommands.run = runBrowserCommands;
    runBrowserCommands();
    createEffect(
      () => undefined,
      () => calledFrom("an effect created after the primitive", runBrowserCommands),
    );
  }
  return (
    <>
      {started.ref ? (
        <div ref={started.ref} class="region" tabindex="-1" data-case-region={props.name}>
          {props.name}
        </div>
      ) : null}
      {read ? <output data-case-value={props.name}>{read()}</output> : null}
      {callbacks.taken ? (
        <output data-case-calls={props.name}>{calls().join(" ") || "none"}</output>
      ) : null}
      <HydrationProbe after={props.name} reading={read} />
    </>
  );
}

function HydrationVisit() {
  const [visits, setVisits] = primitives.createLocalStorage({
    key: "osechi-hydration-visits",
    defaultValue: 0,
  });
  createEffect(
    () => undefined,
    () => setVisits((count) => count + 1),
  );
  return <output data-testid="hydration-visits">{visits()}</output>;
}

function RemovableRegion() {
  const [shown, setShown] = createSignal(true);
  const [departures, setDepartures] = createSignal(0);
  const [presses, setPresses] = createSignal(0);
  const { ref: hover, hovered } = primitives.createHover();
  const { ref: focus, focused } = primitives.createFocusWithin({
    onBlur: () => setDepartures((count) => count + 1),
  });
  const outside = primitives.createClickOutside(() => setPresses((count) => count + 1));

  return (
    <div data-removable>
      <Show
        when={shown()}
        fallback={
          <button type="button" onClick={() => setShown(true)}>
            Bring the region back
          </button>
        }
      >
        <div ref={[hover, focus, outside]} class="region" data-removable-region>
          <button type="button" onClick={() => setShown(false)}>
            Delete this region
          </button>
        </div>
      </Show>
      <p>Pointer over it: {String(hovered())}</p>
      <p>Focus inside it: {String(focused())}</p>
      <p>Times focus left it: {departures()}</p>
      <p>Presses outside it: {presses()}</p>
    </div>
  );
}

export function PrimitivesSection() {
  const [presses, setPresses] = createSignal(0);
  const [clicks, setClicks] = createSignal(0);
  const [departures, setDepartures] = createSignal(0);
  const outside = primitives.createClickOutside(() => setPresses((count) => count + 1));
  const left = primitives.createClickOutside(
    () => setDepartures((count) => count + 1),
    ["focusin"],
  );
  const clicked = primitives.createEventListener("click", () => setClicks((count) => count + 1));

  return (
    <section id="primitives" aria-labelledby="primitives-heading">
      <h2 id="primitives-heading">Primitives</h2>
      <div ref={outside} class="region">
        A region that counts presses outside it
      </div>
      <div ref={clicked} class="region">
        A region that counts clicks on it
      </div>
      <div ref={left} class="region">
        <button type="button">Inside the region</button>
      </div>
      <button type="button" data-after-region>
        After the region
      </button>
      <p>Presses outside the region: {presses()}</p>
      <p>Clicks on the region: {clicks()}</p>
      <p>Times focus moved outside: {departures()}</p>
      {(Object.keys(serverCases) as Primitive[]).map((name) => (
        <CaseProbe name={name} />
      ))}
      <HydrationVisit />
      <HydrationVisit />
      <RemovableRegion />
    </section>
  );
}

placeOnPage(PrimitivesSection, 390);
