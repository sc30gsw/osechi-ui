import { createIdle, createInterval, createTimeout } from "@osechi/primitives";
import { createSignal, For } from "solid-js";
import { placeOnPage } from "#/src/section-order.ts";

const tickLengths = [1000, 250] as const;
const undoMs = 2500;
const awayMs = 2000;

export function TimerHooksSection() {
  const [removed, setRemoved] = createSignal("nothing");
  const [undoing, setUndoing] = createSignal<string | undefined>(undefined);
  const removal = createTimeout((name: string) => {
    setRemoved(name);
    setUndoing(undefined);
  }, undoMs);

  const [ticks, setTicks] = createSignal(0);
  const [tickLength, setTickLength] = createSignal<number>(tickLengths[0]);
  const stopwatch = createInterval(() => setTicks((count) => count + 1), tickLength);

  const idle = createIdle(awayMs, { initialState: false });

  return (
    <section id="timer-hooks" aria-labelledby="timer-hooks-heading">
      <h2 id="timer-hooks-heading">Timer hooks</h2>
      <div role="group" aria-label="createTimeout">
        <button
          type="button"
          onClick={() => {
            setUndoing("Draft");
            removal.start("Draft");
          }}
        >
          Delete the draft
        </button>
        <button
          type="button"
          disabled={undoing() === undefined}
          onClick={() => {
            removal.clear();
            setUndoing(undefined);
          }}
        >
          Undo
        </button>
        <p>
          Being deleted: <output data-testid="timer-hooks-undoing">{undoing() ?? "nothing"}</output>
          . Deleted: <output data-testid="timer-hooks-removed">{removed()}</output>.
        </p>
      </div>
      <div role="group" aria-label="createInterval">
        <button type="button" onClick={stopwatch.toggle}>
          {stopwatch.active() ? "Pause" : "Run"}
        </button>
        <fieldset>
          <legend>Tick length</legend>
          <For each={tickLengths}>
            {(length) => (
              <label>
                <input
                  type="radio"
                  name="timer-hooks-tick-length"
                  checked={tickLength() === length}
                  onChange={() => setTickLength(length)}
                />
                {length} ms
              </label>
            )}
          </For>
        </fieldset>
        <p>
          Ticks: <output data-testid="timer-hooks-ticks">{ticks()}</output>
        </p>
      </div>
      <div role="group" aria-label="createIdle">
        <p>
          Status: <output data-testid="timer-hooks-idle">{idle() ? "Away" : "Here"}</output>
        </p>
      </div>
    </section>
  );
}

placeOnPage(TimerHooksSection, 410);
