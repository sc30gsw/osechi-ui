import { type JSX, renderToString } from "@solidjs/web";
import { expect, test } from "vite-plus/test";
import { Persona, type PersonaPresenceConfig, type PersonaProps } from "#/dist/index.js";
import { partElementOf, type Element } from "#/tests/markup.ts";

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

test("a busy person has no glyph, and one who is not to be disturbed has a bar", () => {
  const badgeOf = (status: PersonaPresenceConfig["status"]) =>
    renderToString(() => <Persona presence={status} presenceOnly />);
  expect(badgeOf("busy")).toContain("osechi-PersonaPresence-root");
  expect(badgeOf("busy")).not.toContain("<svg");
  expect(badgeOf("do-not-disturb")).toContain("<rect");
});

const valueOf = ({ attributes }: Element, name: string) =>
  attributes.find(([given]) => given === name)?.[1];

const styleOf = (html: string, part: string) => valueOf(partElementOf(html, part), "style");

const wordsIn = (html: string) =>
  /osechi-VisuallyHidden-root[^>]*>([^<]*)</.exec(html)?.[1] ?? "nothing";

const awayOutOfOffice = { status: "away", outOfOffice: true } as const;

test.each<[PersonaProps["presence"], PersonaProps["labels"], string]>([
  ["away", undefined, "Away"],
  ["away", { away: "Weg" }, "Weg"],
  ["away", { away: "" }, "nothing"],
  ["away", { away: 5 } as never, "Away"],
  ["away", "Weg" as never, "Away"],
  ["asleep" as never, undefined, "Unknown"],
  [awayOutOfOffice, undefined, "Away, out of office"],
  [awayOutOfOffice, { away: "Weg", outOfOffice: "niet op kantoor" }, "Weg, niet op kantoor"],
  [awayOutOfOffice, { away: "" }, "out of office"],
  [awayOutOfOffice, { outOfOffice: "" }, "Away"],
  [{ status: "out-of-office", outOfOffice: true }, undefined, "Out of office"],
])("the presence %j with the labels %j is read as %j", (presence, labels, words) => {
  expect(
    wordsIn(renderToString(() => <Persona name="Ada" presence={presence} labels={labels} />)),
  ).toBe(words);
});

test("a status is outlined out of office, and one the library does not know is the unknown one", () => {
  const badgeOf = (presence: PersonaProps["presence"]) => {
    const badge = partElementOf(
      renderToString(() => <Persona presence={presence} />),
      "osechi-PersonaPresence-root",
    );
    return ["data-status", "data-variant"].map((name) => valueOf(badge, name));
  };
  expect(badgeOf("away")).toEqual(["away", "filled"]);
  expect(badgeOf(awayOutOfOffice)).toEqual(["away", "outline"]);
  expect(badgeOf("asleep" as never)).toEqual(["unknown", "outline"]);
});

test("a presence of none, or none given, draws no badge and says nothing", () => {
  for (const presence of ["none", undefined, null] as ("none" | undefined)[]) {
    const html = renderToString(() => (
      <Persona>
        <Persona.Avatar />
        <Persona.Presence presence={presence} />
      </Persona>
    ));
    expect(html).toContain("osechi-PersonaAvatar-root");
    expect(html).not.toContain("osechi-PersonaPresence-root");
    expect(wordsIn(html)).toBe("nothing");
  }
});

test("the name is the first line and gives the avatar its initials, and one that is blank or no text gives neither", () => {
  const named = renderToString(() => <Persona name="Ada" />);
  expect(named).toMatch(/osechi-Persona-body[^>]*><div[^>]*data-level="1"[^>]*>Ada<\/div><\/div>/);
  expect(named).toContain(">AD</span>");
  for (const name of [undefined, "", "  ", 5 as never]) {
    const html = renderToString(() => <Persona name={name} />);
    expect(html).toContain("osechi-PersonaAvatar-root");
    expect(html).not.toContain("osechi-Persona-body");
    expect(html.replaceAll(/<[^>]*>/g, "").trim()).toBe("");
  }
});

test("a named size gives the Persona its lengths, and a size the library does not know gives none", () => {
  const rootStyle = (size?: PersonaProps["size"]) =>
    styleOf(
      renderToString(() => <Persona size={size} />),
      "osechi-Persona-root",
    );
  expect(rootStyle("lg")).toContain("--sx-persona-gap:calc(0.875rem * var(--osechi-scale))");
  expect(rootStyle("lg")).toContain("--sx-persona-primary-fz:var(--osechi-font-size-lg)");
  expect(rootStyle()).toBeUndefined();
  expect(rootStyle("huge" as never)).toBeUndefined();
});

test("the badge follows the corners that the avatar itself is given", () => {
  const wrapperStyle = (view: () => JSX.Element) =>
    styleOf(renderToString(view), "osechi-Persona-avatarWrapper");
  const cornersOfFour = "--persona-radius:calc(0.25rem * var(--osechi-scale))";
  expect(wrapperStyle(() => <Persona avatar={{ radius: 4 }} />)).toBe(cornersOfFour);
  expect(
    wrapperStyle(() => (
      <Persona>
        <Persona.Text>Ada</Persona.Text>
        <Persona.Avatar radius={4} />
      </Persona>
    )),
  ).toBe(cornersOfFour);
  expect(wrapperStyle(() => <Persona avatar={{}} />)).toBeUndefined();
});

test("presenceOnly never makes the element given as avatar", () => {
  let made = 0;
  const Own = () => {
    made += 1;
    return <b>Mine</b>;
  };
  renderToString(() => <Persona presenceOnly avatar={<Own />} />);
  expect(made).toBe(0);
  renderToString(() => <Persona avatar={<Own />} />);
  expect(made).toBe(1);
});

function composed(children: () => JSX.Element, presenceOnly = false) {
  const [shown, kept] = renderToString(() => (
    <Persona name="Ada" presenceOnly={presenceOnly}>
      {children()}
    </Persona>
  )).split("<span hidden>");
  return { shown, kept };
}

const textIn = (html: string) => html.replaceAll(/<[^>]*>/g, "");

const afterTheWrapper = (html: string) => html.split("osechi-Persona-avatarWrapper")[1] ?? "";

test("parts given as children are sorted to their places, and everything else is the text", () => {
  const { shown, kept } = composed(() => (
    <>
      <Persona.Presence presence="busy" />
      <b>Ada</b>
      <Persona.Avatar src="/ada.png" />
      {false}
      {" of Rome"}
    </>
  ));
  const [text, avatar] = shown.split("osechi-Persona-avatarWrapper");
  expect(text).toContain("osechi-Persona-body");
  expect(textIn(text.slice(0, text.lastIndexOf("<")))).toBe("Ada of Rome");
  expect(avatar).toContain('src="/ada.png"');
  expect(avatar.indexOf("osechi-PersonaPresence-root")).toBeGreaterThan(
    avatar.indexOf('src="/ada.png"'),
  );
  expect(textIn(`<${avatar}`)).toBe("Busy");
  expect(kept).toBeUndefined();
});

test("children without an avatar or a badge draw only the text", () => {
  const { shown, kept } = composed(() => ["Ada", <b>of Rome</b>]);
  expect(textIn(shown)).toBe("Adaof Rome");
  expect(shown).not.toContain("osechi-Persona-avatarWrapper");
  expect(shown).not.toContain("osechi-PersonaAvatar-root");
  expect(kept).toBeUndefined();
});

test("a part alone has no body for the text", () => {
  const { shown } = composed(() => <Persona.Avatar src="/ada.png" />);
  expect(shown).toContain('src="/ada.png"');
  expect(shown).not.toContain("osechi-Persona-body");
});

test("children that are an empty list leave the lines and the avatar of the props", () => {
  const { shown } = composed(() => []);
  expect(shown).toContain("osechi-PersonaText-root");
  expect(shown).toContain("osechi-PersonaAvatar-root");
});

test("of two avatars and two badges the last of each is shown, and the server keeps the others hidden for hydration", () => {
  const { shown, kept } = composed(() => (
    <>
      <Persona.Avatar src="/first.png" />
      <Persona.Avatar src="/last.png" />
      <Persona.Presence presence="busy" />
      <Persona.Presence presence="away" />
      Ada
    </>
  ));
  expect(afterTheWrapper(shown)).toContain('src="/last.png"');
  expect(shown).not.toContain("/first.png");
  expect(wordsIn(shown)).toBe("Away");
  expect(shown).not.toContain("Busy");
  expect(kept).toContain('src="/first.png"');
  expect(wordsIn(kept)).toBe("Busy");
  expect(kept).not.toContain("Ada");
  expect(kept).not.toContain("/last.png");
  expect(kept).not.toContain("Away");
});

test("presenceOnly shows the badge of the children with the text, and the server keeps the avatar hidden for hydration", () => {
  const { shown, kept } = composed(
    () => (
      <>
        <Persona.Avatar src="/ada.png" />
        <Persona.Presence presence="busy" />
        Ada
      </>
    ),
    true,
  );
  expect(shown).toContain("osechi-PersonaPresence-root");
  expect(shown).not.toContain("osechi-Persona-avatarWrapper");
  expect(shown).not.toContain("/ada.png");
  expect(kept).toContain('src="/ada.png"');
  expect(kept).not.toContain("osechi-PersonaPresence-root");
});
