import { renderToString } from "@solidjs/web";
import { expect, test } from "vite-plus/test";
import { Avatar } from "#/dist/index.js";

const names = ["AL", "GH", "KJ"];

const groupOf = (max: number) =>
  renderToString(() => (
    <Avatar.Group max={max}>
      {names.map((name) => (
        <Avatar>{name}</Avatar>
      ))}
    </Avatar.Group>
  ));

test("the server sends the avatars past max hidden, for the browser to take up, and nothing hidden when all are shown", () => {
  const [shown = "", hidden] = groupOf(1).split("<span hidden");
  expect(shown).toContain("AL");
  expect(shown).toContain("+2");
  expect(names.filter((name) => hidden?.includes(name))).toEqual(["GH", "KJ"]);
  expect(groupOf(3)).not.toContain("<span hidden");
});
