import { expect, test } from "vite-plus/test";
import {
  booleanAttribute,
  declarable,
  declarationsIn,
  isWritable,
  isWritableValue,
  mapWords,
  urlOf,
  withoutImportantOn,
  writtenStyle,
} from "#/src/css-syntax.ts";

test.each(["1px", "(a[b])", "url( a )"])("%j can stand in a stylesheet as a value", (text) => {
  expect(isWritable(text)).toBe(true);
});

test.each([
  " ",
  "a;b",
  "a<b",
  "a!b",
  "a\u0000b",
  "a\\",
  "/*",
  "(a]",
  "a)",
  '"a\n',
  "url(a b)",
  "url(a(b)",
  "url(a\u0001b)",
  "url(a\u000bb)",
  "url(a\u001fb)",
  "url(a\u007fb)",
])("%j cannot stand in a stylesheet as a value", (text) => {
  expect(isWritable(text)).toBe(false);
});

test("only text can be written into a stylesheet", () => {
  expect(isWritableValue("1px")).toBe(true);
  expect(isWritableValue("a;b")).toBe(false);
  expect(isWritableValue(1)).toBe(false);
});

test.each([
  ["red", "red"],
  ["a{b", undefined],
  ["a}b", undefined],
  [" ", undefined],
  ["'a", "'a"],
  ["a;b", undefined],
  ["'a;b'", "'a;b'"],
  ["url(a;b)", "url(a;b)"],
  ["/*;*/", undefined],
  ["'a;b", undefined],
  ["a\\;", undefined],
  ["';'\\\n", undefined],
  ["\\\\ 'a;b'", "\\\\ 'a;b'"],
  ["(';'", undefined],
  ["'a\\';'", "'a\\';'"],
  [5, 5],
  [null, undefined],
  [undefined, undefined],
])("declarable turns %j into %j", (value, kept) => {
  expect(declarable(value)).toBe(kept);
});

test("a boolean attribute is on for true and for an empty string", () => {
  expect(
    ([true, "", false, null, undefined] as const).map((value) => booleanAttribute(value)),
  ).toEqual([true, true, false, false, false]);
});

test.each([
  ["a:b", "a:b"],
  ["a:b\\", "a:b"],
  ["a:b\\\\", "a:b\\\\"],
  ["a:'b", "a:'b'"],
  ["a:'b\\'c'", "a:'b\\'c'"],
  ["a:'b\nc", "a:'b\nc"],
  ["a:'b\\\r\nc", "a:'b\\\r\nc'"],
  ["a:'b\\61 'c", "a:'b\\61 'c"],
  ["a:'b\\61\nc", "a:'b\\61\nc'"],
  ["a:/*b", "a:/*b*/"],
  ["a:/*/", "a:/*/*/"],
  ["a:/*b*/", "a:/*b*/"],
  ["a:url(b", "a:url(b)"],
  ["a:url( b ", "a:url( b )"],
  ["a:url(b c", "a:url(b c)"],
  ["a:url(b\\)", "a:url(b\\))"],
  ["a:([{b", "a:([{b}])"],
  ["a:(b]", "a:(b])"],
  ["a:url b'", "a:url b''"],
  ['a:url("b"', 'a:url("b")'],
  ["a:url( 'b'", "a:url( 'b')"],
  ["a:12url(b'", "a:12url(b'')"],
  ["a:+.5url(b'", "a:+.5url(b'')"],
  ["a:<!--url(b'", "a:<!--url(b')"],
  ["a:-\\75rl(b'", "a:-\\75rl(b'')"],
  ["a:\\75 rl(b'", "a:\\75 rl(b')"],
  ["a:\u00e9url(b'", "a:\u00e9url(b'')"],
  ["a:\u0080url(b'", "a:\u0080url(b'')"],
  ["a:_url(b'", "a:_url(b'')"],
  ["a:\u0000url(b'", "a:\u0000url(b'')"],
  ["a:#url(b'", "a:#url(b'')"],
  ["a:#\\75rl(b'", "a:#\\75rl(b'')"],
  ["a:#(url(b'", "a:#(url(b'))"],
  ["a:@url(b'", "a:@url(b'')"],
])("%j is written as %j, so that nothing at its end stays unfinished", (text, written) => {
  expect(writtenStyle(text)).toBe(written);
});

test.each([
  {
    text: "color:red;width:1px;",
    declarations: [
      ["color", "red"],
      ["width", "1px"],
    ],
  },
  { text: "--x:;color:;:red", declarations: [["--x", ""]] },
  { text: "a b;c:d", declarations: [["c", "d"]] },
  { text: "a b:c", declarations: [] },
  { text: "a /**/:/**/b", declarations: [["a", "/**/b"]] },
  { text: "1a:b", declarations: [] },
  {
    text: "a:(b;c:d);e:f",
    declarations: [
      ["a", "(b;c:d)"],
      ["e", "f"],
    ],
  },
  { text: "a:'b\nc;d:e", declarations: [["d", "e"]] },
  { text: "a:b ! IMPORTANT ", declarations: [["a", "b"]] },
  { text: "a:b!/**/important/**/", declarations: [["a", "b"]] },
  { text: "a:b!i\\6dportant", declarations: [["a", "b"]] },
  { text: "a:b!importantly", declarations: [["a", "b!importantly"]] },
  { text: "a:b!5", declarations: [["a", "b!5"]] },
  { text: "a:!", declarations: [["a", "!"]] },
  { text: "a:b important", declarations: [["a", "b important"]] },
  { text: "a:b @important", declarations: [["a", "b @important"]] },
  { text: "--x:!important", declarations: [["--x", ""]] },
  { text: "--x: /**/ ", declarations: [["--x", ""]] },
  { text: "a:b\\  ", declarations: [["a", "b\\ "]] },
  { text: "\\61 b:c", declarations: [["ab", "c"]] },
  { text: "\\61\r\nb:c", declarations: [["ab", "c"]] },
  { text: "\\61\rb:c", declarations: [["ab", "c"]] },
  { text: "\\61 \nb:c", declarations: [] },
  { text: "\\0:b", declarations: [["\ufffd", "b"]] },
  { text: "\\d800:b", declarations: [["\ufffd", "b"]] },
  { text: "\\dfff:b", declarations: [["\ufffd", "b"]] },
  { text: "\\d7ff:b", declarations: [["\ud7ff", "b"]] },
  { text: "\\e000:b", declarations: [["\ue000", "b"]] },
  { text: "\\10ffff:b", declarations: [["\udbff\udfff", "b"]] },
  { text: "\\110000:b", declarations: [["\ufffd", "b"]] },
  { text: "\\0000611:b", declarations: [["a1", "b"]] },
  { text: "\\g:b", declarations: [["g", "b"]] },
  { text: "-:b", declarations: [] },
])("the declarations in $text are $declarations", ({ text, declarations }) => {
  expect(declarationsIn(text)).toEqual(declarations);
});

test.each([
  ["a:b;--X: c !important ;d:e", "a:b;--x:c;d:e"],
  ["--x:a!important;--x:b!important", "--x:a;--x:b"],
  ["--y:a!important", "--y:a!important"],
  ["--x", "--x"],
])("%j without the important mark on --x is %j", (text, written) => {
  expect(withoutImportantOn("--x", text)).toBe(written);
});

test.each([
  ["a\tb\fc", "<a> <b> <c>"],
  ["a  \n b,c", "<a> <b>,<c>"],
  ["a (b c) , 'd e'", "<a> <(b c)> , <'d e'>"],
  ["a\\ ", "<a\\ >"],
  ["a) b", "<a)> <b>"],
])("the words of %j are each written once, as in %j", (text, written) => {
  expect(mapWords(text, (word) => `<${word}>`)).toBe(written);
});

test.each([
  ["a.png", "url(a.png)"],
  ["", "url()"],
  ["a b", 'url("a b")'],
  ["a'b", 'url("a\'b")'],
  ['a"b', 'url("a\\22 b")'],
  [' "a" ', 'url( "a" )'],
  ["a\\", 'url("a\\5c ")'],
  ["a\\\n\r\f", 'url("a\\5c \\a \\d \\c ")'],
  ['"a" "b"', 'url("\\22 a\\22  \\22 b\\22 ")'],
])("the address %j is written as %s", (address, url) => {
  expect(urlOf(address)).toBe(url);
});
