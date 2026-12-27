import { createTimer, Timer } from "@osechi/core";
import { createSignal, For } from "solid-js";
import { refOf } from "#/src/ref-of.ts";
import { placeOnPage } from "#/src/section-order.ts";
import {
  teaIsReady,
  teaStart,
  timerNames,
  timerSectionId,
  timerStart,
  timerTold,
} from "#/src/sections/timer-setups.ts";

const switches = ["countsUp", "tenths", "stopsAtTwo", "other"] as const;
const actions = [
  ["pause", "Pause"],
  ["resume", "Resume"],
  ["reset", "Reset"],
  ["restart", "Restart"],
] as const;

export function TimerSection() {
  const [on, setOn] = createSignal<readonly (typeof switches)[number][]>([]);
  const [completed, setCompleted] = createSignal(0);
  const [teaLeft, setTeaLeft] = createSignal(teaStart);
  const [teaReady, setTeaReady] = createSignal(false);
  const given = (name: (typeof switches)[number]) => on().includes(name);
  const timer = createTimer({
    countdown: () => !given("countsUp"),
    startMs: () => (given("other") ? 60_000 : timerStart),
    interval: () => (given("tenths") ? 100 : 1000),
    targetMs: () => (given("stopsAtTwo") ? 2000 : undefined),
    onComplete: () => setCompleted((times) => times + 1),
  });
  return (
    <section id={timerSectionId} aria-label="Timer">
      <h2>Timer</h2>
      <Timer ref={refOf("Timer")} controller={timer} aria-label={timerNames.timer}>
        <Timer.Segment ref={refOf("TimerSegment")} type="minutes" />
        <Timer.Separator ref={refOf("TimerSeparator")} />
        <Timer.Segment type="seconds" />
        <Timer.Control ref={refOf("TimerControl")} action="start">
          Start
        </Timer.Control>
        <For each={actions}>
          {([action, label]) => <Timer.Control action={action}>{label}</Timer.Control>}
        </For>
      </Timer>
      <div>
        <Timer controller={timer} format="mm:ss.S" aria-label={timerNames.readout} />{" "}
        <output aria-label={timerNames.told}>
          {completed() > 0 && `${timerTold}, ${completed()}`}
        </output>
      </div>
      <progress aria-label="How far it is" value={timer.progress()} max={1} />
      <div>
        <Timer
          autoStart
          countdown
          startMs={teaStart}
          targetMs={1000}
          interval={500}
          onTick={({ totalMs }) => setTeaLeft(totalMs)}
          onComplete={() => setTeaReady(true)}
          aria-label={timerNames.tea}
        >
          <Timer.Segment type="seconds" pad={1} />
          <Timer.Separator>s</Timer.Separator>
        </Timer>{" "}
        <output aria-label={timerNames.teaTold}>
          {teaReady() ? teaIsReady : `${teaLeft()} ms`}
        </output>
      </div>
      <div role="group" aria-label={timerNames.settings}>
        <For each={switches}>
          {(name) => (
            <label>
              <input
                type="checkbox"
                checked={given(name)}
                onChange={(event) => {
                  const { checked } = event.currentTarget;
                  setOn((held) =>
                    checked ? [...held, name] : held.filter((each) => each !== name),
                  );
                }}
              />
              {timerNames[name]}
            </label>
          )}
        </For>
      </div>
    </section>
  );
}

placeOnPage(TimerSection, 503);
