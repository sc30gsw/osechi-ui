import type { JSX } from "@solidjs/web";
import { createSignal, For, Show } from "solid-js";
import { Box, Button, FocusTrap, Modal, TextInput } from "@osechi/core";
import { pageHasParameter } from "#/src/page-parameter.ts";
import { refOf } from "#/src/ref-of.ts";
import { createToggles, ToggleButtons } from "#/src/toggles.tsx";
import { modalValues } from "#/src/sections/modal-setups.ts";
import { placeOnPage } from "#/src/section-order.ts";

const switches = [
  "Escape closes",
  "Press outside closes",
  "Close button",
  "Overlay",
  "Trap focus",
  "Return focus",
  "Lock scroll",
  "Keep mounted",
  "Within portal",
] as const;

type Switch = (typeof switches)[number];

const layouts = ["Centered", "Full screen"] as const;

type Layout = (typeof layouts)[number];

const extras = [
  "No label",
  "Long text",
  "Own scroll area",
  "Red blurred overlay",
  "Start on the note",
  "Start on a hidden element",
] as const;

type Extra = (typeof extras)[number];

const redAndBlurred = { color: "rgb(255, 0, 0)", backgroundOpacity: 0.3, blur: 4 } as const;

const paragraphs = Array.from({ length: 40 }, (_, index) => `Paragraph ${index + 1}`);

type ScrollAreaProps = { readonly style: JSX.CSSProperties; readonly children: JSX.Element };

function ScrollArea(props: ScrollAreaProps) {
  return (
    <div data-scroll-area="" tabindex={0} style={{ ...props.style, overflow: "auto" }}>
      {props.children}
    </div>
  );
}

export function ModalSection() {
  const [modalOpened, setModalOpened] = createSignal(pageHasParameter(modalValues.openParameter));
  const { has, flip } = createToggles<Switch>(switches);
  const layout = createToggles<Layout>([]);
  const extra = createToggles<Extra>([]);
  const [entered, setEntered] = createSignal(0);
  const [exited, setExited] = createSignal(0);

  return (
    <Box component="section" id="modal" aria-label="Modal">
      <h2>Modal</h2>
      <ToggleButtons names={switches} has={has} flip={flip} />
      <ToggleButtons names={layouts} has={layout.has} flip={layout.flip} />
      <ToggleButtons names={extras} has={extra.has} flip={extra.flip} />
      <Button onClick={() => setModalOpened(true)}>Open modal</Button>
      <p>The app records the modal as {modalOpened() ? "opened" : "closed"}.</p>
      <p>
        The modal finished opening {entered()} times and closing {exited()} times.
      </p>
      <Modal
        label={extra.has("No label") ? undefined : "Settings"}
        attributes={extra.has("No label") ? { content: { "aria-label": "Settings" } } : {}}
        scrollAreaComponent={extra.has("Own scroll area") ? ScrollArea : undefined}
        withinPortal={has("Within portal")}
        portalProps={{ id: "modal-portal", reuseTargetNode: false }}
        overlayProps={extra.has("Red blurred overlay") ? redAndBlurred : {}}
        keepMounted={has("Keep mounted")}
        closeOnEscape={has("Escape closes")}
        closeOnClickOutside={has("Press outside closes")}
        withCloseButton={has("Close button")}
        withOverlay={has("Overlay")}
        trapFocus={has("Trap focus")}
        returnFocus={has("Return focus")}
        lockScroll={has("Lock scroll")}
        centered={layout.has("Centered")}
        fullScreen={layout.has("Full screen")}
        onEnterTransitionEnd={() => setEntered((count) => count + 1)}
        onExitTransitionEnd={() => setExited((count) => count + 1)}
        opened={modalOpened()}
        onClose={() => setModalOpened(false)}
        ref={refOf("Modal")}
      >
        <Show when={extra.has("Start on a hidden element")}>
          <FocusTrap.InitialFocus>Name and content</FocusTrap.InitialFocus>
        </Show>
        <TextInput aria-label="Name" />
        <p>Modal content</p>
        <Show when={extra.has("Start on the note")}>
          <div tabindex={-1} data-autofocus="">
            Read this note first
          </div>
        </Show>
        <Show when={extra.has("Long text")}>
          <For each={paragraphs}>{(text) => <p>{text}</p>}</For>
        </Show>
      </Modal>
      <Button>Page behind</Button>
    </Box>
  );
}

placeOnPage(ModalSection, 180);
