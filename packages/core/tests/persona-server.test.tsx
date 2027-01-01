import { renderToString } from "@solidjs/web";
import { expect, test } from "vite-plus/test";
import { Persona, type PersonaPresenceConfig } from "#/dist/index.js";

const avatarOf = (avatar: Parameters<typeof Persona>[0]["avatar"]) =>
  renderToString(() => <Persona name="Ada" avatar={avatar} />);

test("the server draws an element given as avatar in place of the picture", () => {
  const html = avatarOf(<b>Mine</b>);
  expect(html).toContain("<b>Mine</b>");
  expect(html).not.toContain("osechi-PersonaAvatar-root");
});

test("the server draws the picture with the props given as avatar, also when they are an object with no prototype", () => {
  const props = { src: "/ada.png" };
  for (const avatar of [props, Object.assign(Object.create(null), props)]) {
    const html = avatarOf(avatar);
    expect(html).toContain("osechi-PersonaAvatar-root");
    expect(html).toContain('src="/ada.png"');
  }
});

const glyphOf = (presence: PersonaPresenceConfig) =>
  /<path[^>]*>/.exec(
    renderToString(() => <Persona name="Ada" presence={presence} presenceOnly />),
  )?.[0];

test("a person who is blocked keeps that glyph out of office, and every other status takes the one of out of office", () => {
  const blocked = glyphOf({ status: "blocked" });
  const away = glyphOf({ status: "out-of-office" });
  expect(blocked).toContain("<path");
  expect(away).toContain("<path");
  expect(away).not.toBe(blocked);
  expect(glyphOf({ status: "blocked", outOfOffice: true })).toBe(blocked);
  expect(glyphOf({ status: "available", outOfOffice: true })).toBe(away);
  expect(glyphOf({ status: "do-not-disturb", outOfOffice: true })).toBe(away);
});
