const emailAddress = /(?<![\w.+-])[\w.+-]+(?:@|%40)[\w-]+(?:\.[\w-]+)*\.[a-z]{2,}/i;
const addressLogin = /:\/\/[^\s:/"\\]*:[^\s/"\\]+@/;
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

export function holdsPrivateTerm(text: string, environment: NodeJS.ProcessEnv): boolean {
  const lowerCased = text.toLowerCase();
  return privateTermsIn(environment[privateTermsVariable]).some((term) =>
    lowerCased.includes(term),
  );
}

export function privateTextKinds(text: string, environment: NodeJS.ProcessEnv): string[] {
  const secretVariables = Object.entries(environment)
    .filter(([name]) => name !== privateTermsVariable && secretName.test(name))
    .filter(([, value = ""]) =>
      [value, ...value.split("\n")].some(
        (secret) => secret.length >= shortestSecret && text.includes(secret),
      ),
    )
    .map(([name]) => `the value of ${name}`);
  return [
    ...(emailAddress.test(text) ? ["an email address"] : []),
    ...(addressLogin.test(text) ? ["a login in an address"] : []),
    ...(holdsPrivateTerm(text, environment) ? ["a private term"] : []),
    ...secretVariables,
  ];
}
