import { expect, test } from "vite-plus/test";
import { library, shown } from "#/tests/popover-pages.tsx";

const { FileButton } = library;

test("the control is given none of the props that FileButton reads", () => {
  const given: string[] = [];
  using _page = shown(() => (
    <FileButton
      accept="image/png"
      capture="user"
      disabled
      form="order"
      inputProps={{ "aria-label": "Photo" }}
      multiple
      name="photo"
      onChange={() => undefined}
      ref={() => undefined}
      resetRef={() => undefined}
      {...{ title: "Photo" }}
    >
      {(payload) => {
        given.push(...Object.keys(payload));
        return <button type="button">Photo</button>;
      }}
    </FileButton>
  ));
  expect(given.toSorted()).toEqual(["onClick", "title"]);
});

test("a reset after the FileButton left does nothing", () => {
  let reset: (() => void) | undefined;
  const page = shown(() => (
    <FileButton
      onChange={() => undefined}
      resetRef={(given) => {
        reset = given;
      }}
    >
      {(payload) => (
        <button type="button" {...payload}>
          Photo
        </button>
      )}
    </FileButton>
  ));
  page[Symbol.dispose]();
  expect(reset).not.toThrow();
});
