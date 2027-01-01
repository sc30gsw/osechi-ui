import {
  Button,
  Group,
  Modal,
  type ModalProps,
  ScrollArea,
  type ScrollAreaProps,
  Text,
  TextInput,
} from "@osechi/core";
import { createMediaQuery } from "@osechi/primitives";
import { createSignal, Repeat } from "solid-js";
import { ScrollArea as AppScrollArea } from "#/modal-scene.tsx";
import { argTypesOf } from "virtual:story-controls";
import { expect, userEvent, waitFor, within } from "storybook/test";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { configuratorOf } from "#/configurator-story.tsx";
import {
  afterOpening,
  modalLookStories,
  modalPlays,
  opener,
  overlayOf,
  scrolls,
} from "#/modal-plays.ts";

const meta = {
  component: Modal,
  argTypes: argTypesOf(Modal),
  args: { label: "Settings", opened: false },
  render: (args) => {
    const [opened, setOpened] = createSignal(args.opened);
    return (
      <>
        <Button onClick={() => setOpened(true)}>{opener}</Button>
        <Modal {...args} opened={opened()} onClose={() => setOpened(false)}>
          <TextInput aria-label="Name" />
        </Modal>
      </>
    );
  },
} satisfies ComponentMeta<typeof Modal>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

export const Closed: Story = {};

export const Opened: Story = {
  args: { opened: true },
};

export const OpenedAndClosedByItsCloseButton: Story = {
  args: { withCloseButton: true },
  play: modalPlays.closedByItsCloseButton,
};

export const ClosesOnEscape: Story = {
  args: { closeOnEscape: true },
  play: modalPlays.closesOnEscape,
};

export const StaysOpenOnEscape: Story = {
  args: { closeOnEscape: false },
  play: modalPlays.staysOpenOnEscape,
};

export const ClosesOnAPressOutside: Story = {
  args: { closeOnClickOutside: true },
  play: modalPlays.closesOnAPressOutside,
};

export const StaysOpenOnAPressOutside: Story = {
  args: { closeOnClickOutside: false },
  play: modalPlays.staysOpenOnAPressOutside,
};

export const WithAnOverlay: Story = {
  args: { withOverlay: true },
  play: modalPlays.drawsAnOverlay,
};

export const WithoutAnOverlay: Story = {
  args: { withOverlay: false },
  play: afterOpening(async (dialog) => {
    await expect(overlayOf(dialog)).toBeNull();
  }),
};

export const WithOverlayProps: Story = {
  args: { overlayProps: { "data-given": "overlay" } },
  play: afterOpening(async (dialog) => {
    await expect(overlayOf(dialog)).toHaveAttribute("data-given", "overlay");
  }),
};

export const WithAnOverlayOfItsOwnLook: Story = {
  args: { overlayProps: { color: "rgb(255, 0, 0)", backgroundOpacity: 0.3, blur: 4 } },
  play: afterOpening(async (dialog) => {
    const overlay = overlayOf(dialog);
    await expect(overlay).toHaveClass("osechi-Overlay-root");
    await expect(overlay && getComputedStyle(overlay).backdropFilter).toBe("blur(4px)");
  }),
};

export const WithoutALabel: Story = {
  args: { label: undefined, attributes: { content: { "aria-label": "Settings" } } },
  play: afterOpening(async (dialog) => {
    await expect(within(dialog).queryByRole("heading")).toBeNull();
    await expect(dialog).not.toHaveAttribute("aria-labelledby");
    await expect(within(dialog).getByRole("button", { name: "Close" })).toBeVisible();
  }),
};

export const WithNeitherALabelNorACloseButton: Story = {
  args: {
    label: undefined,
    withCloseButton: false,
    attributes: { content: { "aria-label": "Settings" } },
  },
  play: afterOpening(async (dialog) => {
    await expect(dialog.querySelector("header")).toBeNull();
  }),
};

export const DescribedByItsBody: Story = {
  args: { id: "settings-modal" },
  play: afterOpening(async (dialog) => {
    await expect(dialog).toHaveAttribute("aria-labelledby", "settings-modal-title");
    await expect(dialog).toHaveAttribute("aria-describedby", "settings-modal-body");
  }),
};

export const WithAScrollAreaOfItsOwn: Story = {
  args: { scrollAreaComponent: AppScrollArea },
  play: modalPlays.scrollsInItsScrollArea,
};

function AlwaysWithABar(props: ScrollAreaProps) {
  return <ScrollArea.Autosize {...props} type="always" />;
}

export const WithTheScrollAreaOfTheLibrary: Story = {
  args: { scrollAreaComponent: AlwaysWithABar },
  render: (args) => {
    const [opened, setOpened] = createSignal(args.opened);
    return (
      <>
        <Button onClick={() => setOpened(true)}>{opener}</Button>
        <Modal {...args} opened={opened()} onClose={() => setOpened(false)}>
          <Repeat count={40}>{(index) => <p>Line {index + 1}</p>}</Repeat>
        </Modal>
      </>
    );
  },
  play: afterOpening(async (dialog) => {
    const bar = dialog.querySelector("[class*=scrollbar][data-orientation=vertical]");
    const box = bar?.getBoundingClientRect();
    if (bar === null || box === undefined) throw new Error("The Modal has no scrollbar.");
    const drawn = document.elementFromPoint(box.left + box.width / 2, box.top + 20);
    await expect(bar.contains(drawn)).toBe(true);
  }),
};

export const WithinAPortal: Story = {
  args: { withinPortal: true, portalProps: { reuseTargetNode: false } },
  play: modalPlays.rendersInAPortal,
};

export const InPlaceWithoutAPortal: Story = {
  args: { withinPortal: false },
  play: modalPlays.rendersInPlace,
};

export const HiddenFromAWidth: Story = {
  args: { opened: true, hiddenFrom: "xs" },
  play: modalPlays.isHiddenByItsRoot,
};

export const WithoutACloseButton: Story = {
  args: { withCloseButton: false },
  play: afterOpening(async (dialog) => {
    await expect(within(dialog).queryByRole("button", { name: "Close" })).toBeNull();
  }),
};

export const WithACloseButtonOfItsOwn: Story = {
  args: { closeButtonProps: { "aria-label": "Dismiss settings", size: "lg" } },
  play: afterOpening(async (dialog) => {
    const close = within(dialog).getByRole("button", { name: "Dismiss settings" });
    await expect(close).toHaveAttribute("data-size", "lg");
    await userEvent.click(close);
    await waitFor(() => expect(dialog).not.toBeVisible());
  }),
};

export const DrawsItsBackdropWhenItsStackIdNamesNoStack: Story = {
  args: { stackId: "settings" },
  play: modalPlays.drawsAnOverlay,
};

export const KeepsItsContentWhileClosed: Story = {
  args: { keepMounted: true },
  play: modalPlays.keepsItsContentWhileClosed,
};

export const DropsItsContentWhileClosed: Story = {
  args: { keepMounted: false },
  play: modalPlays.dropsItsContentWhileClosed,
};

export const KeepsItsContentByActivity: Story = {
  args: { keepMounted: true, keepMountedMode: "activity" },
  play: modalPlays.keepsItsContentByActivity,
};

export const HidesItsKeptContentByDisplayNone: Story = {
  args: { keepMounted: true, keepMountedMode: "display-none" },
  play: modalPlays.hidesItsKeptContentByDisplayNone,
};

export const LetsFocusLeaveWithoutTrapFocus: Story = {
  args: { trapFocus: false },
  play: modalPlays.letsFocusLeave,
};

export const KeepsFocusInsideWithTrapFocus: Story = {
  args: { trapFocus: true },
  play: modalPlays.keepsFocusInside,
};

export const LeavesFocusWhereItIsWithoutReturnFocus: Story = {
  args: { returnFocus: false },
  play: modalPlays.leavesFocusWhereItIs,
};

export const ReturnsFocusToTheOpener: Story = {
  args: { returnFocus: true },
  play: modalPlays.returnsFocusToTheOpener,
};

export const LetsThePageScrollWithoutLockScroll: Story = {
  args: { lockScroll: false },
  play: modalPlays.letsThePageScroll,
};

export const LocksThePageScrollWithLockScroll: Story = {
  args: { lockScroll: true },
  play: modalPlays.locksThePageScroll,
};

const look = modalLookStories();

export const Centered: Story = { ...look.Centered, play: look.Centered.play };

export const BelowTheTop: Story = { ...look.BelowTheTop, play: look.BelowTheTop.play };

export const FullScreen: Story = { ...look.FullScreen, play: look.FullScreen.play };

export const FullScreenBelowAWidth: Story = {
  ...look.FullScreenBelowAWidth,
  play: look.FullScreenBelowAWidth.play,
};

export const NotFullScreen: Story = { ...look.NotFullScreen, play: look.NotFullScreen.play };

export const WithItsOwnLook: Story = { ...look.WithItsOwnLook, play: look.WithItsOwnLook.play };

export const SizedToItsContent: Story = {
  ...look.SizedToItsContent,
  play: look.SizedToItsContent.play,
};

export const SizedToContentThatGrows: Story = {
  args: { size: "auto" },
  render: (args) => {
    const [opened, setOpened] = createSignal(args.opened);
    const [columns, setColumns] = createSignal(1);
    return (
      <>
        <Button onClick={() => setOpened(true)}>{opener}</Button>
        <Modal {...args} opened={opened()} onClose={() => setOpened(false)}>
          <Group wrap="nowrap" mb="md">
            <Repeat count={columns()}>
              {(index) => <Text style={{ "white-space": "nowrap" }}>Column {index + 1}</Text>}
            </Repeat>
          </Group>
          <Button onClick={() => setColumns((count) => count + 1)}>Add a column</Button>
        </Modal>
      </>
    );
  },
  play: afterOpening(async (dialog) => {
    const before = dialog.offsetWidth;
    const add = within(dialog).getByRole("button", { name: "Add a column" });
    for (let presses = 0; presses < 3; presses += 1) await userEvent.click(add);
    await waitFor(() => expect(dialog.offsetWidth).toBeGreaterThan(before));
  }),
};

const phone = "(max-width: 50em)";

export const FullScreenOnAPhone: Story = {
  globals: { viewport: { value: "mobile1" } },
  render: (args) => {
    const [opened, setOpened] = createSignal(args.opened);
    const isPhone = createMediaQuery(phone);
    return (
      <>
        <Button onClick={() => setOpened(true)}>{opener}</Button>
        <Modal {...args} opened={opened()} onClose={() => setOpened(false)} fullScreen={isPhone()}>
          <TextInput aria-label="Name" />
        </Modal>
      </>
    );
  },
  play: afterOpening(async (dialog) => {
    await expect(matchMedia(phone).matches).toBe(true);
    await expect(dialog.offsetWidth).toBe(document.documentElement.clientWidth);
  }),
};

export const WithAScaleTransition: Story = {
  ...look.WithAScaleTransition,
  play: look.WithAScaleTransition.play,
};

export const CallsItsTransitionHandlersOnce: Story = {
  ...look.CallsItsTransitionHandlersOnce,
  play: look.CallsItsTransitionHandlersOnce.play,
};

const withALongBody = (props: ModalProps) => {
  const [opened, setOpened] = createSignal(false);
  return (
    <>
      <Button onClick={() => setOpened(true)}>{opener}</Button>
      <Modal {...props} opened={opened()} onClose={() => setOpened(false)}>
        <Repeat count={40}>{(index) => <p>Line {index + 1}</p>}</Repeat>
        <Modal.Footer>
          <Button size="sm">Save</Button>
        </Modal.Footer>
      </Modal>
    </>
  );
};

export const KeepsItsHeaderInView: Story = {
  args: { stickyHeader: true },
  render: withALongBody,
  play: scrolls("header", true),
};

export const ScrollsItsHeaderAway: Story = {
  args: { stickyHeader: false },
  render: withALongBody,
  play: scrolls("header", false),
};

export const KeepsItsFooterInView: Story = {
  args: { stickyFooter: true },
  render: withALongBody,
  play: scrolls("footer", true),
};

export const ScrollsItsFooterAway: Story = {
  args: { stickyFooter: false },
  render: withALongBody,
  play: scrolls("footer", false),
};
