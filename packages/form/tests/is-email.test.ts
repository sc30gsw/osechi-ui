import { expect, test } from "vite-plus/test";
import { emailRegexp, isEmail } from "#/src/index.ts";

const error = "email-error";

test("isEmail fails a value that is not an email address", () => {
  for (const value of [
    "",
    "test",
    "test@test",
    "test@test.",
    "test@test.c",
    "to: test@email.com",
    "test@email.com, other",
    1,
    null,
  ]) {
    expect(isEmail(error)(value)).toBe(error);
  }
  expect(isEmail()("test")).toBe(true);
});

test("isEmail passes an email address", () => {
  for (const value of ["test@email.com", "another@test.cn", "another@test.party"]) {
    expect(isEmail(error)(value)).toBeNull();
  }
});

test("emailRegexp takes a lastIndex, which schema libraries write before each test", () => {
  emailRegexp.lastIndex = 0;
  expect(emailRegexp.test("test@email.com")).toBe(true);
});

test("emailRegexp gives the answers of isEmail, each time it is asked", () => {
  for (const _time of [1, 2]) {
    expect(emailRegexp.test("test@email.com")).toBe(true);
    expect(emailRegexp.test("test@email")).toBe(false);
  }
  expect("test@email.com".replace(emailRegexp, "x")).toBe("x");
});
