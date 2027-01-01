import { Button, createTour, Group, Tour } from "@osechi/core";
import { createSignal, For } from "solid-js";
import { refOf } from "#/src/ref-of.ts";
import { placeOnPage } from "#/src/section-order.ts";
import { createToggles, ToggleButtons } from "#/src/toggles.tsx";

const toggles = ["About the kitchen", "Own close button", "No close"] as const;

const chapters = [
  { title: "Welcome", text: "This is your kitchen." },
  { title: "Your list", text: "What you buy is here." },
  { title: "Your dishes", text: "What you cook is here." },
] as const;

function Chapters() {
  const tour = createTour();
  return (
    <Group gap="xs">
      <For each={chapters}>
        {(chapter, index) => (
          <Button
            size="compact-xs"
            variant={tour.step() === index() ? "filled" : "default"}
            aria-current={tour.step() === index() ? "step" : undefined}
            onClick={() => tour.setStep(index())}
          >
            {chapter.title}
          </Button>
        )}
      </For>
    </Group>
  );
}

export function TourPartsSection() {
  const { has, flip } = createToggles<(typeof toggles)[number]>([]);
  const [isShown, setIsShown] = createSignal(false);
  const [step, setStep] = createSignal(0);
  const [kitchen, setKitchen] = createSignal<HTMLElement>();
  const about = () => (has("About the kitchen") && isShown() ? kitchen() : undefined);
  return (
    <section id="tour-parts" aria-label="Tour parts">
      <h2>Tour parts</h2>
      <ToggleButtons names={toggles} has={has} flip={flip} />
      <Group>
        <Button onClick={() => setIsShown(true)}>Show the welcome</Button>
        <Button ref={setKitchen}>Kitchen</Button>
      </Group>
      <Tour.Root
        ref={refOf("TourRoot")}
        active
        hidden={!isShown()}
        step={step()}
        stepsCount={chapters.length}
        withKeyboardNavigation={isShown()}
        closeOnEscape={isShown()}
        withOverlayInteraction={!isShown()}
        transitionProps={{ transition: "pop" }}
        portalProps={{ id: "tour-parts-portal", reuseTargetNode: false }}
        onStepChange={(next) => setStep(next)}
        onClose={() => {
          setIsShown(false);
          setStep(0);
        }}
      >
        <Tour.Overlay
          ref={refOf("TourOverlay")}
          color="rgb(20 60 120 / 0.6)"
          targetRect={about()?.getBoundingClientRect()}
          withInteraction={has("About the kitchen")}
        />
        <Tour.Beacon ref={refOf("TourBeacon")} target={kitchen()} />
        <Tour.Tooltip
          ref={refOf("TourTooltip")}
          mounted
          targetElement={about()}
          position="right"
          transitionProps={{ duration: 300 }}
        >
          <Tour.CloseButton
            ref={refOf("TourCloseButton")}
            disabled={has("No close")}
            icon={has("Own close button") ? <span>x</span> : undefined}
            iconSize={has("Own close button") ? "0.875rem" : undefined}
            radius={has("Own close button") ? "sm" : undefined}
            size={has("Own close button") ? "lg" : undefined}
            variant={has("Own close button") ? "subtle" : undefined}
          />
          <Tour.Title ref={refOf("TourTitle")}>{chapters[step()].title}</Tour.Title>
          <Tour.Body ref={refOf("TourBody")}>{chapters[step()].text}</Tour.Body>
          <Chapters />
          <Tour.Navigation ref={refOf("TourNavigation")} />
        </Tour.Tooltip>
      </Tour.Root>
    </section>
  );
}

placeOnPage(TourPartsSection, 209);
