import { Button, Group } from "@osechi/core";
import { type CountdownReturn, createCountdown } from "@osechi/primitives";
import { createSignal } from "solid-js";
import { placeOnPage } from "#/src/section-order.ts";

function twoDigits(part: number): string {
  return part.toString().padStart(2, "0");
}

function clockFace(countdown: CountdownReturn): string {
  const { days, hours, minutes, seconds } = countdown.formatted();
  return [days * 24 + hours, minutes, seconds].map(twoDigits).join(":");
}

export function CountdownSection() {
  const [fine, setFine] = createSignal(false);
  const [sent, setSent] = createSignal(0);
  const [restarts, setRestarts] = createSignal(false);
  const [finished, setFinished] = createSignal(0);
  const [saleEnds, setSaleEnds] = createSignal<number | string>();

  const code = createCountdown({
    countStart: 5000,
    interval: () => (fine() ? 100 : 1000),
    onComplete: () => {
      setFinished((times) => times + 1);
      if (restarts()) code.start();
    },
  });
  const sale = createCountdown({ targetDate: saleEnds });
  const secondsLeft = () => (code.count() / 1000).toFixed(fine() ? 1 : 0);

  return (
    <section id="countdown" aria-labelledby="countdown-heading">
      <h2 id="countdown-heading">Countdown</h2>
      <div role="group" aria-label="From a duration">
        <label>
          <input
            type="checkbox"
            checked={fine()}
            onChange={(event) => setFine(event.currentTarget.checked)}
          />
          interval 100
        </label>
        <label>
          <input
            type="checkbox"
            checked={restarts()}
            onChange={(event) => setRestarts(event.currentTarget.checked)}
          />
          start again in onComplete
        </label>
        <Group>
          <Button
            disabled={code.running()}
            onClick={() => {
              setSent((times) => times + 1);
              code.start();
            }}
          >
            {code.running() ? `Send again in ${secondsLeft()} s` : "Send the code"}
          </Button>
          <Button onClick={() => code.stop()}>Stop</Button>
          <Button onClick={() => code.reset()}>Reset</Button>
        </Group>
        <p>
          Left: <output data-testid="countdown-left">{secondsLeft()}</output> s, running:{" "}
          <output data-testid="countdown-running">{code.running() ? "yes" : "no"}</output>, codes
          sent: <output data-testid="countdown-sent">{sent()}</output>, onComplete calls:{" "}
          <output data-testid="countdown-finished">{finished()}</output>
        </p>
      </div>
      <div role="group" aria-label="To a date">
        <Group>
          <Button onClick={() => setSaleEnds(Date.now() + 4000)}>Sale ends in 4 seconds</Button>
          <Button onClick={() => setSaleEnds(Date.now() + 90_061_000)}>
            Sale ends in 25 hours
          </Button>
          <Button onClick={() => setSaleEnds("not a date")}>Invalid date</Button>
          <Button onClick={() => setSaleEnds(undefined)}>No date</Button>
        </Group>
        <p>
          The sale: <output data-testid="countdown-sale">{clockFace(sale)}</output>,{" "}
          <output data-testid="countdown-sale-state">{sale.running() ? "on now" : "not on"}</output>
        </p>
      </div>
    </section>
  );
}

placeOnPage(CountdownSection, 405);
