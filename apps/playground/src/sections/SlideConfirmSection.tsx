import { SlideConfirm, type SlideConfirmProps } from "@osechi/animated";
import { Button, Group } from "@osechi/core";
import { createSignal, For } from "solid-js";
import { refOf } from "#/src/ref-of.ts";
import { placeOnPage } from "#/src/section-order.ts";
import {
  slideConfirmSectionId,
  slideConfirmSetups,
  slideConfirmStatuses,
  slideConfirmTexts,
} from "#/src/sections/slide-confirm-setups.ts";
import { createToggles, namesOf, propsOf, ToggleButtons } from "#/src/toggles.tsx";

const toggles = namesOf(slideConfirmSetups);

export function SlideConfirmSection() {
  const { has, flip } = createToggles<(typeof toggles)[number]>([]);
  const [asked, setAsked] = createSignal(0);
  const [refused, setRefused] = createSignal(0);
  const [unlocked, setUnlocked] = createSignal(0);
  const [published, setPublished] = createSignal(0);
  const [status, setStatus] = createSignal<SlideConfirmProps["status"]>("idle");
  let answer = Promise.withResolvers<void>();
  const askTheBank = () => {
    setAsked((count) => count + 1);
    answer = Promise.withResolvers<void>();
    return answer.promise;
  };

  return (
    <section id={slideConfirmSectionId} aria-label="SlideConfirm">
      <h2>SlideConfirm</h2>
      <SlideConfirm
        ref={refOf("SlideConfirm")}
        label={slideConfirmTexts.label}
        hint={slideConfirmTexts.hint}
        pendingLabel={slideConfirmTexts.pending}
        doneLabel={slideConfirmTexts.done}
        failedLabel={slideConfirmTexts.failed}
        onConfirm={askTheBank}
        onError={() => setRefused((count) => count + 1)}
        {...propsOf(slideConfirmSetups, has)}
      />
      <Group my="md">
        <Button variant="default" onClick={() => answer.resolve()}>
          Bank agrees
        </Button>
        <Button variant="default" onClick={() => answer.reject(new Error("refused"))}>
          Bank refuses
        </Button>
      </Group>
      <p>
        Payments sent: {asked()}. Payments refused: {refused()}.
      </p>
      <ToggleButtons names={toggles} has={has} flip={flip} />
      <h3>Without words for each status</h3>
      <SlideConfirm
        color="green"
        label={slideConfirmTexts.quiet}
        hint="Press again to unlock"
        resetAfter={Infinity}
        onConfirm={() => setUnlocked((count) => count + 1)}
      />
      <p>Times unlocked: {unlocked()}.</p>
      <h3>A status that the app holds</h3>
      <SlideConfirm
        label={
          <span>
            Slide to <em>{slideConfirmTexts.held}</em>
          </span>
        }
        hint="Press again to publish"
        pendingLabel="Publishing"
        doneLabel="Published"
        failedLabel="Not published"
        status={status()}
        onConfirm={() => setPublished((count) => count + 1)}
      />
      <Group my="md">
        <For each={slideConfirmStatuses}>
          {(name) => (
            <Button
              variant="default"
              aria-pressed={status() === name ? "true" : "false"}
              onClick={() => setStatus(name)}
            >
              {name}
            </Button>
          )}
        </For>
      </Group>
      <p>Requests to publish: {published()}.</p>
    </section>
  );
}

placeOnPage(SlideConfirmSection, 518);
