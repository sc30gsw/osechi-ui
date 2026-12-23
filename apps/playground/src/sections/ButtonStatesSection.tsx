import { Button } from "@osechi/core";
import { createSignal } from "solid-js";
import { refOf } from "#/src/ref-of.ts";
import { placeOnPage } from "#/src/section-order.ts";

export function ButtonStatesSection() {
  const [busy, setBusy] = createSignal(false);
  const [clicks, setClicks] = createSignal(0);
  const [focuses, setFocuses] = createSignal(0);
  const [blurs, setBlurs] = createSignal(0);
  const [submits, setSubmits] = createSignal(0);

  return (
    <section id="button-states" aria-label="Button states and group">
      <h2>Button states and group</h2>
      <Button
        data-testid="button-toggle-loading"
        variant="default"
        size="compact-sm"
        onClick={() => setBusy((current) => !current)}
      >
        Toggle loading
      </Button>
      <Button
        data-testid="button-stateful"
        loading={busy()}
        leftSection="L"
        rightSection="R"
        onClick={() => setClicks((count) => count + 1)}
        onFocus={() => setFocuses((count) => count + 1)}
        onBlur={() => setBlurs((count) => count + 1)}
      >
        Stateful action
      </Button>
      <Button
        data-testid="button-data-disabled"
        data-disabled
        onClick={() => setClicks((count) => count + 1)}
      >
        Data disabled action
      </Button>
      <output data-testid="button-clicks">{clicks()}</output>
      <output data-testid="button-focuses">{focuses()}</output>
      <output data-testid="button-blurs">{blurs()}</output>
      <Button.Group ref={refOf("ButtonGroup")} aria-label="Counter actions">
        <Button variant="default">-</Button>
        <Button.GroupSection ref={refOf("ButtonGroupSection")} variant="default">
          42
        </Button.GroupSection>
        <Button variant="default">+</Button>
      </Button.Group>
      <Button.Group aria-label="Compact counter">
        <Button variant="default" size="compact-lg">
          -
        </Button>
        <Button.GroupSection size="compact-lg">42</Button.GroupSection>
        <Button variant="default" size="compact-lg">
          +
        </Button>
      </Button.Group>
      <Button.Group aria-label="Dashed counter">
        <Button variant="default">-</Button>
        <Button.GroupSection vars={() => ({ root: { "--section-bd": "4px dashed red" } })}>
          42
        </Button.GroupSection>
        <Button variant="default">+</Button>
      </Button.Group>
      <form
        aria-label="Submits"
        onSubmit={(event) => {
          event.preventDefault();
          setSubmits((count) => count + 1);
        }}
      >
        <Button renderRoot={(root) => <button {...root} />}>Returned button</Button>
        <Button type="submit">Submit</Button>
        <output data-testid="button-submits">{submits()}</output>
      </form>
    </section>
  );
}

placeOnPage(ButtonStatesSection, 20);
