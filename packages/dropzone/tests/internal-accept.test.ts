import { expect, test } from "vite-plus/test";
import { acceptOfDrag, acceptOfDrop, isAccepted, pickerTypes } from "#/src/internal-accept.ts";

const file = (name: string, type = "") => ({ name, type });

test("a list and a record of types with no extensions give the same accept", () => {
  expect(acceptOfDrop(["image/png", "image/*"])).toBe("image/png,image/*");
  expect(acceptOfDrop({ "image/png": [], "image/*": [] })).toBe("image/png,image/*");
});

test("a wildcard with extensions counts in a drag, and only its extensions count in a drop", () => {
  const accept = { "image/*": [".png", ".gif"], "text/csv": ".csv" };
  expect(acceptOfDrag(accept)).toBe("image/*,.png,.gif,text/csv,.csv");
  expect(acceptOfDrop(accept)).toBe(".png,.gif,text/csv,.csv");
});

test("an entry that is no MIME type and no extension counts for nothing, and with no other every file passes", () => {
  expect(acceptOfDrop(["png", "image/png"])).toBe("image/png");
  expect(acceptOfDrop(["image/*.", "image/*", ".png?", ".png"])).toBe("image/*,.png");
  expect(acceptOfDrop(["png"])).toBeUndefined();
  expect(acceptOfDrop([])).toBeUndefined();
  expect(isAccepted(file("a.exe"), acceptOfDrop([]))).toBe(true);
});

test("an entry that is no text counts for nothing", () => {
  const read = (json: string) => JSON.parse(json);
  expect(acceptOfDrop(read('[null, "image/png", 3]'))).toBe("image/png");
  expect(acceptOfDrag(read('{ "image/png": [null, ".png"] }'))).toBe("image/png,.png");
});

test("a wildcard of any family counts", () => {
  expect(acceptOfDrop(["font/*"])).toBe("font/*");
});

test.each([
  [file("a.png", "image/png"), "image/png", true],
  [file("a.png", "IMAGE/PNG"), "image/png", true],
  [file("a.jpg", "image/jpeg"), "image/png", false],
  [file("a.jpg", "image/jpeg"), "image/png, image/jpeg", true],
  [file("a.jpg", "image/jpeg"), "image/*", true],
  [file("a.txt", "text/plain"), "image/*", false],
  [file("A.PNG"), ".png", true],
  [file("a.tar.gz"), ".gz", true],
  [file("png"), ".png", false],
  [{ type: "image/png" }, ".png", false],
])("%o against %s passes: %s", (given, accept, passes) => {
  expect(isAccepted(given, accept)).toBe(passes);
});

test("the picker gets one group, described by its extensions, or by its types without any", () => {
  expect(pickerTypes({ "image/png": ".png", "text/csv": [".csv", ".png"] })).toEqual([
    {
      description: ".png, .csv",
      accept: { "image/png": [".png"], "text/csv": [".csv", ".png"] },
    },
  ]);
  expect(pickerTypes(["image/png", "image/gif"])).toEqual([
    { description: "image/png, image/gif", accept: { "image/png": [], "image/gif": [] } },
  ]);
});

test("the picker gets no type it refuses, and no group when none is left", () => {
  expect(pickerTypes({ ".png": [], "image/png": ["png"], "image/gif": [".gif"] })).toEqual([
    { description: ".gif", accept: { "image/gif": [".gif"] } },
  ]);
  expect(pickerTypes([".png"])).toBeUndefined();
  expect(pickerTypes(undefined)).toBeUndefined();
});

test("an extension listed alone refuses no drag, for a drag tells no name, and the drop counts it", () => {
  expect(isAccepted(file("", "text/javascript"), acceptOfDrag([".js"]))).toBe(true);
  expect(isAccepted(file("", "image/heif"), acceptOfDrag(["image/png", ".heic"]))).toBe(true);
  expect(isAccepted(file("a.js", "text/javascript"), acceptOfDrop([".js"]))).toBe(true);
  expect(isAccepted(file("a.gif", "image/gif"), acceptOfDrop([".js"]))).toBe(false);
});
