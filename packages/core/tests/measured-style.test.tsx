import { renderToString } from "@solidjs/web";
import { createRenderEffect, createUniqueId } from "solid-js";
import { expect, test } from "vite-plus/test";
import { keepMeasures } from "#/src/measured-style.ts";

function idGivenAfter(create: () => void): string {
  let id = "";
  renderToString(() => {
    create();
    id = createUniqueId();
    return "";
  });
  return id;
}

test("on the server, what follows a measured part has the id that it has in the browser, where the part makes one effect", () => {
  const afterAnEffect = idGivenAfter(() =>
    createRenderEffect(
      () => undefined,
      () => {},
    ),
  );
  expect(afterAnEffect).not.toBe(idGivenAfter(() => {}));
  expect(idGivenAfter(() => keepMeasures({}, ["--size"]))).toBe(afterAnEffect);
});

test("on the server a measured part keeps the style it is given", () => {
  const given = { style: { color: "red" } };
  expect(keepMeasures(given, ["--size"])).toEqual(given);
});
