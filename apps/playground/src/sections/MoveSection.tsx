import {
  clampMovePosition,
  createMouse,
  createMousePosition,
  createMove,
  createRadialMove,
  createReducedMotion,
  createTilt,
  type MovePosition,
  normalizeRadialValue,
} from "@osechi/primitives";
import { createSignal, Show } from "solid-js";
import { placeOnPage } from "#/src/section-order.ts";

const arrows: Readonly<Record<string, number>> = {
  ArrowRight: 1,
  ArrowUp: 1,
  ArrowLeft: -1,
  ArrowDown: -1,
};

const percent = (share: number) => Math.round(share * 100);

function MovePad() {
  const [position, setPosition] = createSignal<MovePosition>({ x: 0.2, y: 0.6 });
  const [rtl, setRtl] = createSignal(false);
  const [locked, setLocked] = createSignal(false);
  const [shown, setShown] = createSignal(true);
  const [drags, setDrags] = createSignal({ started: 0, ended: 0 });
  const { ref, active } = createMove(
    setPosition,
    {
      shouldStart: () => !locked(),
      onScrubStart: () => setDrags(({ started, ended }) => ({ started: started + 1, ended })),
      onScrubEnd: () => setDrags(({ started, ended }) => ({ started, ended: ended + 1 })),
    },
    () => (rtl() ? "rtl" : "ltr"),
  );
  const fromLeft = () => (rtl() ? 1 - position().x : position().x);

  return (
    <div role="group" aria-label="createMove">
      <label>
        <input
          type="checkbox"
          checked={rtl()}
          onChange={(event) => setRtl(event.currentTarget.checked)}
        />
        rtl
      </label>
      <label>
        <input
          type="checkbox"
          checked={locked()}
          onChange={(event) => setLocked(event.currentTarget.checked)}
        />
        refuse presses
      </label>
      <Show when={shown()} fallback={<p>The pad is gone.</p>}>
        <div ref={ref} class="move-pad" data-testid="move-pad" data-active={active() || undefined}>
          Drag anywhere in this pad
          <span
            class="move-thumb"
            style={{ left: `${percent(fromLeft())}%`, top: `${percent(position().y)}%` }}
          />
        </div>
      </Show>
      <button
        type="button"
        onClick={() => setPosition(({ x, y }) => clampMovePosition({ x: x + 0.25, y }))}
      >
        Add 25 to x
      </button>
      <button type="button" onClick={() => setShown((now) => !now)}>
        Show or remove the pad
      </button>
      <p>
        Position:{" "}
        <output data-testid="move-position">
          {percent(position().x)}, {percent(position().y)}
        </output>
      </p>
      <p>
        Drag:{" "}
        <output data-testid="move-drag">
          {active() ? "on" : "off"}, started {drags().started}, ended {drags().ended}
        </output>
      </p>
    </div>
  );
}

function Dial(props: {
  angle: number;
  step: number;
  locked: boolean;
  onAngle: (angle: number) => void;
  onSave: (angle: number) => void;
}) {
  const { ref, active } = createRadialMove((angle) => props.onAngle(angle), {
    step: () => props.step,
    shouldStart: () => !props.locked,
    onChangeEnd: (angle) => props.onSave(angle),
  });

  return (
    <div
      ref={ref}
      class="move-dial"
      role="slider"
      tabindex="0"
      aria-label="Angle"
      aria-valuemin="0"
      aria-valuemax="359"
      aria-valuenow={props.angle}
      data-active={active() || undefined}
      style={{ rotate: `${props.angle}deg` }}
      onKeyDown={(event) => {
        const direction = arrows[event.key];
        if (direction === undefined) return;
        event.preventDefault();
        const turned = normalizeRadialValue(
          (props.angle + direction * props.step + 360) % 360,
          props.step,
        );
        props.onAngle(turned);
        props.onSave(turned);
      }}
    />
  );
}

function RemovableDial() {
  const [angle, setAngle] = createSignal(0);
  const [saved, setSaved] = createSignal(0);
  const [coarse, setCoarse] = createSignal(true);
  const [locked, setLocked] = createSignal(false);
  const [shown, setShown] = createSignal(true);

  return (
    <div role="group" aria-label="createRadialMove">
      <label>
        <input
          type="checkbox"
          checked={coarse()}
          onChange={(event) => setCoarse(event.currentTarget.checked)}
        />
        step 15
      </label>
      <label>
        <input
          type="checkbox"
          checked={locked()}
          onChange={(event) => setLocked(event.currentTarget.checked)}
        />
        refuse presses
      </label>
      <Show when={shown()} fallback={<p>The dial is gone.</p>}>
        <Dial
          angle={angle()}
          step={coarse() ? 15 : 1}
          locked={locked()}
          onAngle={(next) => setAngle(next)}
          onSave={(next) => setSaved(next)}
        />
      </Show>
      <button type="button" onClick={() => setShown((now) => !now)}>
        Show or remove the dial
      </button>
      <p>
        Angle: <output data-testid="radial-angle">{angle()}</output>, kept at the release:{" "}
        <output data-testid="radial-saved">{saved()}</output>
      </p>
    </div>
  );
}

function MousePlace() {
  const [resetOnExit, setResetOnExit] = createSignal(false);
  const { ref, x, y } = createMouse({ resetOnExit });
  const page = createMousePosition();

  return (
    <div role="group" aria-label="createMouse and createMousePosition">
      <label>
        <input
          type="checkbox"
          checked={resetOnExit()}
          onChange={(event) => setResetOnExit(event.currentTarget.checked)}
        />
        resetOnExit
      </label>
      <div ref={ref} class="move-pad" data-testid="mouse-area">
        Move the mouse over this area
      </div>
      <p>
        In the area:{" "}
        <output data-testid="mouse-in-area">
          {x()}, {y()}
        </output>
      </p>
      <p>
        On the page:{" "}
        <output data-testid="mouse-on-page">
          {Math.round(page.x())}, {Math.round(page.y())}
        </output>
      </p>
    </div>
  );
}

function TiltCard() {
  const [trackWindow, setTrackWindow] = createSignal(false);
  const reduced = createReducedMotion();
  const { ref, roll, tilt, source } = createTilt({ trackWindow });
  const degrees = (share: number) => (reduced() ? 0 : share * 40);

  return (
    <div role="group" aria-label="createTilt">
      <label>
        <input
          type="checkbox"
          checked={trackWindow()}
          onChange={(event) => setTrackWindow(event.currentTarget.checked)}
        />
        trackWindow
      </label>
      <div ref={ref} class="move-stage" data-testid="tilt-card">
        <div
          class="move-card"
          style={{
            transform: `perspective(400px) rotateX(${degrees(roll())}deg) rotateY(${degrees(tilt())}deg)`,
          }}
        >
          A card that tilts
        </div>
      </div>
      <p>
        Roll and tilt:{" "}
        <output data-testid="tilt-values">
          {roll().toFixed(2)}, {tilt().toFixed(2)}
        </output>{" "}
        from <output data-testid="tilt-source">{source()}</output>
      </p>
    </div>
  );
}

export function MoveSection() {
  return (
    <section id="move" aria-labelledby="move-heading">
      <h2 id="move-heading">Moves and the mouse</h2>
      <MovePad />
      <RemovableDial />
      <MousePlace />
      <TiltCard />
    </section>
  );
}

placeOnPage(MoveSection, 410);
