import type { DateFormatter } from "@osechi/dates";
import { expect, fn, screen, userEvent, waitFor, type within } from "storybook/test";

type Canvas = ReturnType<typeof within>;

type CanvasContext = { readonly canvas: Canvas };

type Period = { readonly control: string; readonly text: string; readonly date: string };

type Words = {
  readonly periods: readonly [Period, Period];
  readonly range: string;
  readonly name: string;
};

const dropdown = () =>
  waitFor(async () => {
    const open = screen.queryAllByRole("dialog");
    await expect(open).toHaveLength(1);
    return open[0] as HTMLElement;
  });

const closed = () => waitFor(() => expect(screen.queryAllByRole("dialog")).toHaveLength(0));

const pressed = async (name: string) => {
  await dropdown();
  await userEvent.click(screen.getByRole("button", { name }));
};

const inWords: DateFormatter = ({ date }) => (date ? "Chosen" : "");

export function pickerInputStories({ name, periods: [first, second], range }: Words) {
  const input = (canvas: Canvas) => canvas.getByLabelText(name);
  const open = async (canvas: Canvas) => {
    await userEvent.click(input(canvas));
    await dropdown();
  };
  return {
    Picked: {
      args: { type: "default", onChange: fn(), onDropdownClose: fn() },
      play: async ({
        args,
        canvas,
      }: CanvasContext & {
        readonly args: { readonly onChange?: unknown; readonly onDropdownClose?: unknown };
      }) => {
        await open(canvas);
        await pressed(first.control);
        await closed();
        await expect(input(canvas)).toHaveTextContent(first.text);
        await expect(args.onChange).toHaveBeenCalledWith(first.date);
        await expect(args.onDropdownClose).toHaveBeenCalledOnce();
      },
    },
    Held: {
      args: { value: first.date, onChange: fn() },
      play: async ({
        args,
        canvas,
      }: CanvasContext & { readonly args: { readonly onChange?: unknown } }) => {
        await open(canvas);
        await pressed(second.control);
        await closed();
        await expect(args.onChange).toHaveBeenCalledWith(second.date);
        await expect(input(canvas)).toHaveTextContent(first.text);
      },
    },
    StaysOpen: {
      args: { closeOnChange: false, popoverProps: { shadow: "md" }, onDropdownClose: fn() },
      play: async ({
        args,
        canvas,
      }: CanvasContext & { readonly args: { readonly onDropdownClose?: unknown } }) => {
        await open(canvas);
        await pressed(first.control);
        await expect(input(canvas)).toHaveTextContent(first.text);
        await expect(args.onDropdownClose).not.toHaveBeenCalled();
        await dropdown();
        await userEvent.keyboard("{Escape}");
        await closed();
      },
    },
    ClosesOnceARangeIsPicked: {
      args: { type: "range", closeOnChange: true, labelSeparator: "–" },
      play: async ({ canvas }: CanvasContext) => {
        await open(canvas);
        await pressed(first.control);
        await pressed(second.control);
        await closed();
        await expect(input(canvas)).toHaveTextContent(range);
      },
    },
    InOrder: {
      args: { type: "multiple", sortDates: true, dropdownType: "popover" },
      play: async ({ canvas }: CanvasContext) => {
        await open(canvas);
        await pressed(second.control);
        await pressed(first.control);
        await expect(input(canvas)).toHaveTextContent(`${first.text}, ${second.text}`);
        await userEvent.keyboard("{Escape}");
        await closed();
      },
    },
    AsPicked: {
      args: { type: "multiple", sortDates: false },
      play: async ({ canvas }: CanvasContext) => {
        await open(canvas);
        await pressed(second.control);
        await pressed(first.control);
        await expect(input(canvas)).toHaveTextContent(`${second.text}, ${first.text}`);
        await userEvent.keyboard("{Escape}");
        await closed();
      },
    },
    InAModal: {
      args: {
        dropdownType: "modal",
        applyOnSubmit: true,
        modalProps: { radius: "lg" },
        submitButtonLabel: "Take it",
        submitButtonProps: { variant: "filled" },
      },
      play: async ({ canvas }: CanvasContext) => {
        await open(canvas);
        await pressed(first.control);
        await expect(input(canvas)).not.toHaveTextContent(first.text);
        await pressed("Take it");
        await closed();
        await expect(input(canvas)).toHaveTextContent(first.text);
      },
    },
    EachPressInAModal: {
      args: { dropdownType: "modal", applyOnSubmit: false, closeOnChange: false },
      play: async ({ canvas }: CanvasContext) => {
        await open(canvas);
        await pressed(first.control);
        await expect(input(canvas)).toHaveTextContent(first.text);
        await userEvent.keyboard("{Escape}");
        await closed();
      },
    },
    Formatted: {
      args: { defaultValue: first.date, valueFormat: "YYYY/MM/DD" },
      play: async ({ canvas }: CanvasContext) => {
        await expect(input(canvas)).toHaveTextContent(first.date.replaceAll("-", "/"));
      },
    },
    InOtherWords: {
      args: { defaultValue: first.date, valueFormatter: inWords },
      play: async ({ canvas }: CanvasContext) => {
        await expect(input(canvas)).toHaveTextContent("Chosen");
      },
    },
    Clearable: {
      args: {
        clearable: true,
        clearSectionMode: "both",
        clearButtonProps: { "aria-label": "Empty it" },
        rightSection: "R",
        placeholder: "Nothing yet",
        defaultValue: first.date,
      },
      play: async ({ canvas }: CanvasContext) => {
        await expect(canvas.getByText("R")).toBeVisible();
        await userEvent.click(canvas.getByRole("button", { name: "Empty it" }));
        await expect(input(canvas)).toHaveTextContent("Nothing yet");
        await expect(canvas.queryByRole("button", { name: "Empty it" })).toBeNull();
      },
    },
    NotClearable: {
      args: { clearable: false, defaultValue: first.date },
      play: async ({ canvas }: CanvasContext) => {
        await expect(canvas.getAllByRole("button")).toHaveLength(1);
      },
    },
    SectionAlone: {
      args: {
        clearable: true,
        clearSectionMode: "rightSection",
        rightSection: "R",
        defaultValue: first.date,
      },
      play: async ({ canvas }: CanvasContext) => {
        await expect(canvas.getByText("R")).toBeVisible();
        await expect(canvas.getAllByRole("button")).toHaveLength(1);
      },
    },
    ClearButtonAlone: {
      args: {
        clearable: true,
        clearSectionMode: "clear",
        clearButtonProps: { "aria-label": "Empty it" },
        rightSection: "R",
        defaultValue: first.date,
      },
      play: async ({ canvas }: CanvasContext) => {
        await expect(canvas.queryByText("R")).toBeNull();
        await expect(canvas.getByRole("button", { name: "Empty it" })).toBeVisible();
      },
    },
    ReadOnly: {
      args: { readOnly: true, defaultValue: first.date },
      play: async ({ canvas }: CanvasContext) => {
        await userEvent.click(input(canvas));
        await expect(input(canvas)).not.toHaveAttribute("aria-haspopup");
        await expect(screen.queryAllByRole("dialog")).toHaveLength(0);
      },
    },
    NotReadOnly: {
      args: { readOnly: false },
      play: async ({ canvas }: CanvasContext) => {
        await expect(input(canvas)).toHaveAttribute("aria-haspopup", "dialog");
      },
    },
    InAForm: {
      args: { name: "when", form: "booking", defaultValue: first.date },
      play: async ({ canvasElement }: { readonly canvasElement: HTMLElement }) => {
        const sent = canvasElement.querySelector<HTMLInputElement>('input[name="when"]');
        await expect(sent).toHaveValue(first.date);
        await expect(sent).toHaveAttribute("form", "booking");
      },
    },
  } as const;
}
