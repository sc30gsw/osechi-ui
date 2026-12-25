const emailAddress = /(?<![\w.+-])[\w.+-]+(?:@|%40)[\w-]+(?:\.[\w-]+)*\.[a-z]{2,}/gi;
const privateName = /TOKEN|KEY|SECRET|PASSWORD|PRIVATE/;
const shortestPrivateValue = 8;

function escaped(text: string): string {
  return JSON.stringify(text).slice(1, -1);
}

export function privateValuesIn(environment: NodeJS.ProcessEnv): string[] {
  const [local = "", domain = ""] = (environment.CLAUDE_CODE_USER_EMAIL ?? "").split("@");
  const named = Object.entries(environment).flatMap(([name, value = ""]) =>
    privateName.test(name) ? [value, ...value.split("\n")] : [],
  );
  const values = [...named, local, domain].filter((value) => value.length >= shortestPrivateValue);
  const forms = values.flatMap((value) => [value, escaped(value), escaped(escaped(value))]);
  return [...new Set(forms)].toSorted((a, b) => b.length - a.length);
}

export function withoutPrivateText(text: string, values: readonly string[]): string {
  return values.reduce(
    (kept, value) => kept.replaceAll(value, "[private]"),
    text.replaceAll(emailAddress, "[email]"),
  );
}

export function jsonLineWithoutPrivateText(line: string, values: readonly string[]): string {
  const cleaned = (_key: string, value: unknown): unknown => {
    if (typeof value === "string") return withoutPrivateText(value, values);
    if (typeof value !== "object" || value === null || Array.isArray(value)) return value;
    return Object.fromEntries(
      Object.entries(value).map(([key, kept]) => [withoutPrivateText(key, values), kept]),
    );
  };
  let parsed: unknown;
  try {
    parsed = JSON.parse(line, cleaned);
  } catch {
    return withoutPrivateText(line, values);
  }
  return JSON.stringify(parsed);
}
