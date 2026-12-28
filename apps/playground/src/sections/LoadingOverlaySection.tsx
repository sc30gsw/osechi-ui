import { Button, LoadingOverlay, TextInput } from "@osechi/core";
import { createSignal } from "solid-js";
import { refOf } from "#/src/ref-of.ts";
import { placeOnPage } from "#/src/section-order.ts";
import { createToggles, ToggleButtons } from "#/src/toggles.tsx";

const toggles = [
  "Loading",
  "Fade slowly",
  "Dots loader",
  "Own content",
  "Own label",
  "Blur the form",
] as const;

type Toggle = (typeof toggles)[number];

function CancellableOverlay() {
  const [opening, setOpening] = createSignal(true);
  const countCreations = () => {
    let created = 0;
    return (element: HTMLElement) => {
      created += 1;
      element.dataset.created = String(created);
    };
  };
  const countButton = countCreations();
  const countNote = countCreations();
  return (
    <div
      data-testid="loading-overlay-cancellable"
      style={{ position: "relative", padding: "3rem 1rem", "max-width": "24rem" }}
    >
      <Button onClick={() => setOpening(true)}>Open the profile</Button>
      <LoadingOverlay
        visible={opening()}
        loadingLabel="Opening the profile"
        loaderProps={{
          children: (
            <Button ref={countButton} onClick={() => setOpening(false)}>
              Cancel
            </Button>
          ),
        }}
        overlayProps={{ children: <span ref={countNote}>One moment</span> }}
      />
    </div>
  );
}

export function LoadingOverlaySection() {
  const { has, flip } = createToggles<Toggle>([]);
  return (
    <section id="loading-overlay" aria-label="LoadingOverlay">
      <h2>LoadingOverlay</h2>
      <div
        data-testid="loading-overlay-form"
        style={{ position: "relative", padding: "1rem", "max-width": "24rem" }}
      >
        <TextInput label="Your name" name="loading-overlay-name" />
        <TextInput label="Your city" name="loading-overlay-city" />
        <LoadingOverlay
          ref={refOf("LoadingOverlay")}
          data-testid="loading-overlay-live"
          visible={has("Loading")}
          loadingLabel={has("Own label") ? "Saving your profile" : undefined}
          transitionProps={{ duration: has("Fade slowly") ? 600 : 0, keepMounted: true }}
          loaderProps={{
            type: has("Dots loader") ? "dots" : "oval",
            children: has("Own content") ? "Saving your profile" : undefined,
          }}
          overlayProps={{ blur: has("Blur the form") ? 2 : undefined, radius: "md" }}
        />
      </div>
      <ToggleButtons names={toggles} has={has} flip={flip} />
      <CancellableOverlay />
    </section>
  );
}

placeOnPage(LoadingOverlaySection, 61);
