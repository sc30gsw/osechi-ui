import type * as Library from "#/src/index.ts";
import {
  byTestId,
  type FontFamilySection,
  library,
  type Read,
  theToken,
} from "#/tests/font-family.ts";
import type { ComponentName } from "#/tests/fixtures.ts";

const { Editable } = library;

const reads = {
  Editable: [["root", theToken, byTestId("Editable")]],
  EditableArea: [["root", theToken, byTestId("Editable.Area")]],
  EditableCancelTrigger: [["root", theToken, byTestId("Editable.CancelTrigger")]],
  EditableControl: [["root", theToken, byTestId("Editable.Control")]],
  EditableEditTrigger: [["root", theToken, byTestId("Editable.EditTrigger")]],
  EditableInput: [["root", theToken, byTestId("Editable.Input")]],
  EditablePreview: [["root", theToken, byTestId("Editable.Preview")]],
  EditableSubmitTrigger: [["root", theToken, byTestId("Editable.SubmitTrigger")]],
  EditableTextarea: [["root", theToken, byTestId("Editable.Textarea")]],
} satisfies {
  readonly [Name in keyof typeof Library as Name extends ComponentName ? Name : never]?: Read[];
};

export const editableFontFamily: FontFamilySection = {
  markup: () => (
    <>
      <Editable data-testid="Editable" defaultValue="Tea">
        <Editable.Area data-testid="Editable.Area">
          <Editable.Preview data-testid="Editable.Preview" />
        </Editable.Area>
        <Editable.Control data-testid="Editable.Control">
          <Editable.EditTrigger data-testid="Editable.EditTrigger">Edit</Editable.EditTrigger>
        </Editable.Control>
      </Editable>
      <Editable aria-label="Tea" editing>
        <Editable.Input data-testid="Editable.Input" />
        <Editable.SubmitTrigger data-testid="Editable.SubmitTrigger">Save</Editable.SubmitTrigger>
        <Editable.CancelTrigger data-testid="Editable.CancelTrigger">Cancel</Editable.CancelTrigger>
      </Editable>
      <Editable aria-label="Note" editing>
        <Editable.Textarea data-testid="Editable.Textarea" />
      </Editable>
    </>
  ),
  reads,
};

type Own = typeof reads;

declare module "#/tests/font-family.ts" {
  interface FontFamilyReads extends Own {}
}
