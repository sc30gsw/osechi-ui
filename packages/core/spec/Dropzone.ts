import { expect, vi } from "vite-plus/test";
import {
  drag,
  dropzone,
  fullScreen,
  inputIn,
  onDropzone,
  png,
  settledEvents,
} from "#/spec/dropzone-actions.ts";
import { dropzoneDrags } from "#/spec/dropzone-drags.ts";
import { dropzoneFiles } from "#/spec/dropzone-files.ts";
import { dropzoneMembers } from "#/spec/dropzone-members.ts";
import { type DropzoneEntry, dropzoneReference as reference } from "#/spec/dropzone-reference.ts";
import { expectRefusedOutside, computed, fixture, testColours, unbuilt } from "#/spec/fixtures.ts";
import type { FunctionSpec } from "#/spec/format.ts";
import { settled } from "#/spec/shared.ts";

const { salmon, olive } = testColours;

const pdf = new File(["x"], "a.pdf", { type: "application/pdf" });

const dragged = { accept: [png()], reject: [pdf] };

const statuses = ["Accept", "Reject", "Idle", "Uploading"] as const;

const besidePage = vi.fn();

const looks: readonly DropzoneEntry[] = [
  onDropzone({
    id: "Dropzone.colors.given",
    says: "acceptColor paints it while files that can be dropped are over it, with the variant it is given",
    about: "prop acceptColor",
    given: { acceptColor: salmon, variant: "filled" },
    act: async ({ root }) => {
      drag(root, "dragenter");
      await settledEvents();
      expect(settled(root, "background-color")).toBe(salmon);
    },
  }),
  onDropzone({
    id: "Dropzone.colors.reject",
    says: "rejectColor paints it while files that cannot be dropped are over it, and red does unless it is given",
    about: "prop rejectColor",
    given: { accept: ["image/png"], variant: "filled", rejectColor: olive },
    act: async ({ root, update }) => {
      drag(root, "dragenter", dragged.reject);
      await settledEvents();
      expect(settled(root, "background-color"), "given").toBe(olive);
      update({ rejectColor: "red" });
      const red = settled(root, "background-color");
      update({ rejectColor: undefined });
      expect(settled(root, "background-color"), "not given").toBe(red);
    },
  }),
  onDropzone({
    id: "Dropzone.colors.variant",
    says: "variant light paints acceptColor and rejectColor as a tint, filled as the colour itself, and it is light unless given",
    about: "prop variant",
    given: { acceptColor: salmon },
    act: async ({ root, update }) => {
      drag(root, "dragenter");
      await settledEvents();
      const byDefault = settled(root, "background-color");
      update({ variant: "light" });
      expect(settled(root, "background-color"), "light").toBe(byDefault);
      update({ variant: "filled" });
      expect(settled(root, "background-color"), "filled").toBe(salmon);
      expect(byDefault, "the default").not.toBe(salmon);
    },
  }),
  {
    id: "Dropzone.variant.data",
    says: "variant writes data-variant on the root, which is light unless it is given",
    about: "prop variant",
    fixture: dropzone(),
    assert: ({ root, update }) => {
      expect(root.dataset.variant, "by default").toBe("light");
      update({ variant: "filled" });
      expect(root.dataset.variant, "given").toBe("filled");
    },
    status: "holds",
  },
  {
    id: "Dropzone.radius.value",
    says: "radius sets the corners through --dropzone-radius, and those of the overlay that loading shows",
    about: "prop radius",
    fixture: dropzone({ radius: 11, loading: true }),
    assert: ({ root, at }) => {
      expect(computed(root, "border-top-left-radius"), "root").toBe("11px");
      expect(
        computed(at({ of: "Overlay", part: "root" }), "border-top-left-radius"),
        "overlay",
      ).toBe("11px");
    },
    status: "holds",
  },
  {
    id: "Dropzone.radius.variable",
    says: "--dropzone-radius on the root sets the corners, and without it the overlay that loading shows has the corners of the root",
    about: "variable --dropzone-radius",
    fixture: dropzone({ loading: true, vars: () => ({ root: { "--dropzone-radius": "13px" } }) }),
    assert: ({ root, at, update }) => {
      const corners = () => [
        computed(root, "border-top-left-radius"),
        computed(at({ of: "Overlay", part: "root" }), "border-top-left-radius"),
      ];
      expect(corners(), "given").toEqual(["13px", "13px"]);
      update({ vars: undefined });
      const [ofRoot, ofOverlay] = corners();
      expect(ofOverlay, "not given").toBe(ofRoot);
      expect(ofRoot, "not given").not.toBe("0px");
    },
    status: "holds",
  },
  {
    id: "Dropzone.pointer-events.inner",
    says: "the content takes no presses unless enablePointerEvents is given",
    about: "prop enablePointerEvents",
    fixture: dropzone(),
    assert: ({ at, update }) => {
      const inner = at({ part: "inner" });
      expect(computed(inner, "pointer-events"), "by default").toBe("none");
      update({ enablePointerEvents: true });
      expect(computed(inner, "pointer-events"), "given").toBe("auto");
      expect(inner.dataset.enablePointerEvents, "data-enable-pointer-events").toBe("");
    },
    status: "holds",
  },
];

const content: readonly DropzoneEntry[] = [
  onDropzone({
    id: "Dropzone.status.parts",
    says: "Dropzone.Accept, Dropzone.Reject, Dropzone.Idle and Dropzone.Uploading each show their children in their own state alone, text in a span",
    about: "export DropzoneAccept",
    given: { accept: ["image/png"] },
    act: async ({ root, at, update }) => {
      const inner = at({ part: "inner" });
      expect(inner.textContent, "before").toBe("idle");
      for (const [status, files] of Object.entries(dragged)) {
        drag(root, "dragenter", files);
        await settledEvents();
        expect(inner.textContent, `files to ${status}`).toBe(status);
        expect(inner.querySelector("span")?.textContent, "its span").toBe(status);
        drag(root, "dragleave", files);
        await settledEvents();
      }
      update({ progress: 0 });
      expect(inner.textContent, "with a progress").toBe("uploading");
      expect(inner.querySelector("span")?.textContent, "its span").toBe("uploading");
    },
  }),
  ...(["Reject", "Idle", "Uploading"] as const).map((status): DropzoneEntry => ({
    id: `Dropzone.status.${status.toLowerCase()}-outside`,
    says: `Dropzone${status} rendered outside a Dropzone throws an error that names both`,
    about: `export Dropzone${status}`,
    fixture: fixture("Box", {}),
    assert: (rendered) =>
      expectRefusedOutside(rendered, `Dropzone${status}`, {
        member: `Dropzone.${status}`,
        root: "Dropzone",
      }),
    status: "holds",
  })),
  {
    id: "Dropzone.statics.members",
    says: "Dropzone carries DropzoneAccept, DropzoneReject, DropzoneIdle, DropzoneUploading and DropzoneFullScreen as Accept, Reject, Idle, Uploading and FullScreen",
    about: "export DropzoneFullScreen",
    fixture: dropzone(),
    assert: ({ exports }) => {
      for (const member of [...statuses, "FullScreen"]) {
        expect(Reflect.get(Object(exports["Dropzone"]), member), member).toBe(
          exports[`Dropzone${member}`],
        );
      }
    },
    status: "holds",
  },
  {
    id: "Dropzone.statics.mime-types",
    says: "MIME_TYPES names the types of common files, and IMAGE_MIME_TYPE and the lists beside it group them",
    about: "export MIME_TYPES",
    fixture: dropzone(),
    assert: ({ exports }) => {
      const types = Object(exports["MIME_TYPES"]) as Record<string, string>;
      const listOf = (name: string) => [...(exports[name] as readonly string[])];
      const named = (...keys: string[]) => keys.map((key) => types[key]);
      expect(types.png, "png").toBe("image/png");
      expect(listOf("IMAGE_MIME_TYPE"), "images").toEqual(
        named("png", "gif", "jpeg", "svg", "webp", "avif", "heic", "heif"),
      );
      expect(listOf("PDF_MIME_TYPE"), "PDF").toEqual(named("pdf"));
      expect(listOf("MS_WORD_MIME_TYPE"), "Word").toEqual(named("doc", "docx"));
      expect(listOf("MS_EXCEL_MIME_TYPE"), "Excel").toEqual(named("xls", "xlsx"));
      expect(listOf("MS_POWERPOINT_MIME_TYPE"), "PowerPoint").toEqual(named("ppt", "pptx"));
      expect(listOf("EXE_MIME_TYPE"), "programs").toEqual(named("exe"));
    },
    status: "holds",
  },
  {
    id: "Dropzone.statics.error-codes",
    says: "ErrorCode names the code of each error that a rule gives",
    about: "export ErrorCode",
    fixture: dropzone(),
    assert: ({ exports }) => {
      expect(exports["ErrorCode"]).toEqual({
        FileInvalidType: "file-invalid-type",
        FileTooLarge: "file-too-large",
        FileTooSmall: "file-too-small",
        TooManyFiles: "too-many-files",
      });
    },
    status: "holds",
  },
];

const inputs: readonly DropzoneEntry[] = [
  {
    id: "Dropzone.input.name",
    says: "name is the name of the file input inside, which has none unless it is given",
    about: "prop name",
    fixture: dropzone(),
    assert: ({ container, update }) => {
      expect(inputIn(container).hasAttribute("name"), "by default").toBe(false);
      update({ name: "photos" });
      expect(inputIn(container).name, "given").toBe("photos");
    },
    status: "holds",
  },
  {
    id: "Dropzone.input.props",
    says: "inputProps reach the file input inside, which is named file upload unless they name it",
    about: "prop inputProps",
    fixture: dropzone(),
    assert: ({ container, update }) => {
      const input = inputIn(container);
      expect([input.type, input.ariaLabel, input.tabIndex], "by default").toEqual([
        "file",
        "file upload",
        -1,
      ]);
      update({ inputProps: { "aria-label": "Photos", required: true } });
      expect([input.ariaLabel, input.required], "given").toEqual(["Photos", true]);
    },
    status: "holds",
  },
  {
    id: "Dropzone.input.required",
    says: "a required input without a file takes the focus when its form is checked, so that the browser can say what is missing",
    about: "prop inputProps",
    fixture: dropzone({ inputProps: { required: true } }),
    assert: ({ container, update }) => {
      const input = inputIn(container);
      for (const required of [true, ""]) {
        update({ inputProps: { required } });
        input.blur();
        expect(
          [input.reportValidity(), document.activeElement === input],
          `required=${JSON.stringify(required)}`,
        ).toEqual([false, true]);
      }
    },
    status: "holds",
  },
  {
    id: "Dropzone.focus.kept",
    says: "the root keeps the focus while it loads and uploads, though Tab does not stop at it then",
    about: "part root",
    fixture: dropzone(),
    assert: ({ root, update }) => {
      root.focus();
      for (const given of [{ loading: true }, { loading: false, progress: 40 }]) {
        update(given);
        expect([document.activeElement === root, root.tabIndex], JSON.stringify(given)).toEqual([
          true,
          -1,
        ]);
      }
    },
    status: "holds",
  },
  {
    id: "Dropzone.focus.auto",
    says: "autoFocus focuses the root when it comes on the page, and not again",
    about: "prop autoFocus",
    fixture: dropzone({ autoFocus: true }),
    assert: ({ root, update }) => {
      expect(document.activeElement, "once on the page").toBe(root);
      root.blur();
      update({ loading: true });
      update({ loading: false });
      expect(document.activeElement, "once loading ends").not.toBe(root);
    },
    status: "holds",
  },
  {
    id: "Dropzone.loading.loader-props",
    says: "loaderProps reach the loader that loading shows",
    about: "prop loaderProps",
    fixture: dropzone({ loading: true, loaderProps: { type: "dots" } }),
    assert: ({ at }) => {
      expect(at({ of: "Loader", part: "root" }).dataset.type).toBe("dots");
    },
    status: "holds",
  },
  {
    id: "Dropzone.loading.label",
    says: "loadingLabel is the text of the status that loading shows, Loading unless given",
    about: "prop loadingLabel",
    fixture: dropzone({ loading: true }),
    assert: ({ at, update }) => {
      const status = at({ of: "LoadingOverlay", part: "root" });
      expect(status.textContent, "with none given").toBe("Loading");
      update({ loadingLabel: "Reading the photos" });
      expect(status.textContent, "given").toBe("Reading the photos");
      expect(status.ariaBusy, "its changes are told while the root is busy").toBe("false");
    },
    status: "holds",
  },
  {
    id: "Dropzone.progress.bar",
    says: "progress draws a Progress with its value, named Upload progress, and undefined takes it away",
    about: "prop progress",
    fixture: dropzone({ progress: 0 }),
    assert: ({ root, all, at, update }) => {
      const bar = () => root.querySelector('[role="progressbar"]');
      expect([bar()?.ariaValueNow, bar()?.ariaLabel], "at 0").toEqual(["0", "Upload progress"]);
      update({ progress: 40 });
      expect(bar()?.ariaValueNow, "at 40").toBe("40");
      update({ progressProps: { "aria-label": undefined, size: undefined } });
      expect(
        [bar()?.ariaLabel, computed(at({ part: "progress" }), "height")],
        "an undefined in progressProps replaces the name and the size of the bar",
      ).toEqual([null, "8px"]);
      update({ progress: undefined });
      expect(all({ part: "progressWrapper" }), "not given").toEqual([]);
    },
    status: "holds",
  },
  {
    id: "Dropzone.progress.props",
    says: "progressProps reach the Progress that progress shows, and class and style join those of its part",
    about: "prop progressProps",
    fixture: dropzone({
      progress: 40,
      progressProps: { "aria-label": "Photos", size: 9, class: "mine", style: { opacity: 0.5 } },
    }),
    assert: ({ root, at, update }) => {
      const progress = at({ part: "progress" });
      expect(root.querySelector('[role="progressbar"]')?.ariaLabel, "its name").toBe("Photos");
      expect(computed(progress, "height"), "its size").toBe("9px");
      expect(computed(progress, "opacity"), "its style").toBe("0.5");
      expect([...progress.classList], "its class").toContain("mine");
      update({ progressProps: { indeterminate: true } });
      const bar = root.querySelector('[role="progressbar"]');
      expect([bar?.ariaValueNow, root.ariaBusy], "with no known end").toEqual([null, "true"]);
    },
    status: "holds",
  },
  {
    id: "Dropzone.role.button",
    says: "the root is a button while a click and a key open the file dialog, one that aria-disabled marks when disabled, and its input then takes no focus and is hidden",
    about: "part root",
    fixture: dropzone(),
    assert: ({ root, container, update }) => {
      const told = () => [root.role, root.ariaDisabled, inputIn(container).checkVisibility()];
      expect(told(), "at rest").toEqual(["button", null, false]);
      update({ disabled: true });
      expect(told(), "disabled").toEqual(["button", "true", false]);
      for (const given of [
        { disabled: undefined, activateOnClick: false },
        { activateOnClick: undefined, activateOnKeyboard: false },
        { activateOnKeyboard: undefined, inputProps: { required: true } },
        { inputProps: undefined, loading: true },
        { loading: undefined, progress: 40 },
      ]) {
        update(given);
        expect(told(), JSON.stringify(given)).toEqual(["presentation", null, true]);
      }
      update({ progress: undefined, role: "group" });
      expect(told(), "given").toEqual(["group", null, true]);
    },
    status: "holds",
  },
  {
    id: "Dropzone.busy.root",
    says: "the root is aria-busy while it loads or uploads, and not otherwise",
    about: "part root",
    fixture: dropzone(),
    assert: ({ root, update }) => {
      expect(root.ariaBusy, "at rest").toBeNull();
      update({ loading: true });
      expect(root.ariaBusy, "loading").toBe("true");
      update({ loading: false, progress: 40 });
      expect(root.ariaBusy, "uploading").toBe("true");
      update({ progress: undefined });
      expect(root.ariaBusy, "at rest again").toBeNull();
    },
    status: "holds",
  },
  {
    id: "Dropzone.a11y.axe",
    says: "it breaks no WCAG 2 A or AA rule of axe, at rest, with a required input, uploading, disabled and loading",
    about: "part root",
    fixture: dropzone(),
    assert: async ({ axe, update }) => {
      for (const given of [
        {},
        { inputProps: { required: true } },
        { inputProps: undefined, progress: 40 },
        { progress: undefined, disabled: true },
        { disabled: false, loading: true },
      ]) {
        update(given);
        expect(await axe(), JSON.stringify(given)).toEqual([]);
      }
    },
    status: "holds",
  },
];

const cover: readonly DropzoneEntry[] = [
  {
    id: "Dropzone.full-screen.z-index",
    says: "Dropzone.FullScreen is at 9999 unless zIndex is given",
    about: "prop zIndex",
    fixture: fullScreen(),
    assert: ({ root, update }) => {
      expect(computed(root, "z-index"), "by default").toBe("9999");
      update({ zIndex: 5 });
      expect(computed(root, "z-index"), "given").toBe("5");
    },
    status: "holds",
  },
  {
    id: "Dropzone.full-screen.z-index-variable",
    says: "--dropzone-full-screen-z-index on the root of Dropzone.FullScreen sets its z-index",
    about: "variable --dropzone-full-screen-z-index",
    fixture: fullScreen({ vars: () => ({ root: { "--dropzone-full-screen-z-index": "7" } }) }),
    assert: ({ root }) => {
      expect(computed(root, "z-index")).toBe("7");
    },
    status: "holds",
  },
  {
    id: "Dropzone.full-screen.portal",
    says: "Dropzone.FullScreen renders in a Portal, which takes portalProps",
    about: "prop portalProps",
    fixture: fixture("Box", {}, [
      unbuilt(
        "DropzoneFullScreen",
        { onDrop: besidePage, portalProps: { target: "body" } },
        "Drop",
      ),
    ]),
    assert: ({ container }) => {
      const cover = document.querySelector(".osechi-DropzoneFullScreen-root");
      expect(cover, "on the page").not.toBeNull();
      expect(container.contains(cover), "in place").toBe(false);
      expect(cover?.closest("body > *")?.parentElement, "in its target").toBe(document.body);
    },
    status: "holds",
  },
  {
    id: "Dropzone.full-screen.in-place",
    says: "withinPortal={false} renders Dropzone.FullScreen in place",
    about: "prop withinPortal",
    fixture: fullScreen(),
    assert: ({ root, container }) => {
      expect(container.contains(root)).toBe(true);
    },
    status: "holds",
  },
];

export const dropzoneSpec: FunctionSpec<typeof reference> = {
  reference,
  entries: [
    ...dropzoneMembers,
    ...dropzoneFiles,
    ...dropzoneDrags,
    ...looks,
    ...content,
    ...inputs,
    ...cover,
  ],
};
