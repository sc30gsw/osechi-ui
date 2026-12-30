import { flush } from "solid-js";
import { expect } from "vite-plus/test";
import { fixture } from "#/spec/fixtures.ts";
import type { FunctionSpec, Reference, Rendered } from "#/spec/format.ts";
import type * as Library from "#/src/index.ts";

const reference = {
  props: [],
  parts: [],
  variables: [],
  exports: ["createEditable"],
} as const satisfies Reference;

const target = fixture("Box", {}, "Target");

const libraryOf = ({ exports }: Rendered) => exports as unknown as typeof Library;

function editing(rendered: Rendered, options: Library.EditableOptions = {}) {
  const calls: string[] = [];
  const editable = rendered.inside(() =>
    libraryOf(rendered).createEditable({
      onChange: (value) => void calls.push(`change ${value}`),
      onEditingChange: (now) => void calls.push(`editing ${now}`),
      onValueCommit: (value) => void calls.push(`commit ${value}`),
      onValueRevert: (value) => void calls.push(`revert ${value}`),
      ...options,
    }),
  );
  flush();
  return {
    ...editable,
    calls: () => calls.splice(0),
    state: () => {
      flush();
      return [editable.value(), editable.editing()];
    },
  };
}

export const createEditableSpec: FunctionSpec<typeof reference> = {
  reference,
  entries: [
    {
      id: "createEditable.options.defaults",
      says: "with no options it holds an empty text, is not edited, and gives the settings a component without props has",
      about: "export createEditable",
      fixture: target,
      assert: (rendered) => {
        const editable = editing(rendered);
        expect(editable.state(), "the state").toEqual(["", false]);
        expect(
          [
            editable.activationMode(),
            editable.submitMode(),
            editable.selectOnFocus(),
            editable.disabled(),
            editable.readOnly(),
          ],
          "the settings",
        ).toEqual(["focus", "both", true, false, false]);
        expect(editable.calls(), "calls").toEqual([]);
      },
      status: "holds",
    },
    {
      id: "createEditable.commands.in-one-handler",
      says: "commands called one after another each see what the one before did: a text set right after edit is no part of what a cancel gives back, and a submit commits the text just set",
      about: "export createEditable",
      fixture: target,
      assert: (rendered) => {
        const editable = editing(rendered, { defaultValue: "Tea" });
        editable.edit();
        editable.setValue("Milk");
        editable.cancel();
        expect(editable.state(), "the cancel").toEqual(["Tea", false]);
        editable.edit();
        editable.setValue("Milk");
        editable.submit();
        expect(editable.state(), "the submit").toEqual(["Milk", false]);
        expect(editable.calls().at(-1), "the commit").toBe("commit Milk");
        editable.submit();
        editable.cancel();
        expect(editable.calls(), "with no edit").toEqual([]);
      },
      status: "holds",
    },
    {
      id: "createEditable.set-value.without-an-edit",
      says: "setValue changes the text without an edit too, and a cancel later gives back the text of its own edit",
      about: "export createEditable",
      fixture: target,
      assert: (rendered) => {
        const editable = editing(rendered, { defaultValue: "Tea" });
        editable.setValue("Milk");
        expect(editable.state(), "set").toEqual(["Milk", false]);
        editable.edit();
        flush();
        editable.setValue("Water");
        flush();
        editable.cancel();
        expect(editable.state(), "cancelled").toEqual(["Milk", false]);
      },
      status: "holds",
    },
    {
      id: "createEditable.lock.edit",
      says: "disabled and readOnly refuse an edit, and end none",
      about: "export createEditable",
      fixture: target,
      assert: (rendered) => {
        for (const lock of [{ disabled: true }, { readOnly: true }]) {
          const locked = editing(rendered, lock);
          locked.edit();
          expect(locked.state(), "refused").toEqual(["", false]);
          const edited = editing(rendered, { ...lock, defaultEditing: true });
          expect(edited.state(), "goes on").toEqual(["", true]);
          edited.submit();
          expect(edited.calls(), "submitted").toEqual(["editing false", "commit "]);
        }
      },
      status: "holds",
    },
    {
      id: "createEditable.edit.inside-a-callback",
      says: "an edit started in onValueCommit goes on, for an app that edits again when the text is not valid",
      about: "export createEditable",
      fixture: target,
      assert: (rendered) => {
        const editable: Library.EditableController = editing(rendered, {
          defaultValue: "Tea",
          onValueCommit: (value) => {
            if (value === "") editable.edit();
          },
        });
        editable.edit();
        flush();
        editable.setValue("");
        editable.submit();
        flush();
        expect(editable.editing(), "an empty text").toBe(true);
        editable.setValue("Milk");
        editable.submit();
        flush();
        expect(editable.editing(), "a text").toBe(false);
      },
      status: "holds",
    },
  ],
};
