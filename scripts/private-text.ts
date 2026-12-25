const emailAddress = /(?<![\w.+-])[\w.+-]+(?:@|%40)[\w-]+(?:\.[\w-]+)*\.[a-z]{2,}/gi;
const addressLogin = /(?<=:\/\/)[^\s:@/"\\]+:[^\s@/"\\]+(?=@)/g;
const secretName = /token|key|secret|pass|private|credential/i;
const shortestSecret = 8;
const termSeparator = /[,\n]/;

export const privateTermsVariable = "OSECHI_PRIVATE_TERMS";

export function privateTermsIn(value: string | undefined): string[] {
  return (value ?? "")
    .split(termSeparator)
    .map((term) => term.trim().toLowerCase())
    .filter((term) => term.length > 0);
}

function escaped(text: string): string {
  return JSON.stringify(text).slice(1, -1);
}

export function privateTextIn(environment: NodeJS.ProcessEnv): RegExp {
  const [local = "", domain = ""] = (environment.CLAUDE_CODE_USER_EMAIL ?? "").split("@");
  const secrets = Object.entries(environment)
    .filter(([name]) => name !== privateTermsVariable && secretName.test(name))
    .flatMap(([, value = ""]) => [value, ...value.split("\n")])
    .concat(local, domain)
    .filter((value) => value.length >= shortestSecret);
  const forms = [...secrets, ...privateTermsIn(environment[privateTermsVariable])]
    .flatMap((value) => [value, escaped(value), escaped(escaped(value))])
    .toSorted((a, b) => b.length - a.length);
  const patterns = [...new Set(forms)].map((form) => RegExp.escape(form));
  return new RegExp(patterns.length === 0 ? "(?!)" : patterns.join("|"), "gi");
}

export function withoutPrivateText(text: string, privateText: RegExp): string {
  return text
    .replaceAll(privateText, "[private]")
    .replaceAll(addressLogin, "[private]")
    .replaceAll(emailAddress, "[email]");
}

export function jsonLineWithoutPrivateText(line: string, privateText: RegExp): string {
  const cleaned = (_key: string, value: unknown): unknown => {
    if (typeof value === "string") return withoutPrivateText(value, privateText);
    if (typeof value !== "object" || value === null || Array.isArray(value)) return value;
    return Object.fromEntries(
      Object.entries(value).map(([key, kept]) => [withoutPrivateText(key, privateText), kept]),
    );
  };
  let parsed: unknown;
  try {
    parsed = JSON.parse(line, cleaned);
  } catch {
    return withoutPrivateText(line, privateText);
  }
  return JSON.stringify(parsed);
}
