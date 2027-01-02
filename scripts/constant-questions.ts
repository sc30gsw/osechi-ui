const question = /\b(stry(?:MutAct|Cov)_\w+)\(("\d+"(?:, "\d+")*)\)(?!;)/g;
const refInACondition = /\bref=\{(?=stryMutAct_\w+\("\d+"\) \? (?:\[\]|(\(\) => undefined)) : )/g;

function endOfBraces(code: string, start: number): number {
  let depth = 1;
  let at = start;
  while (depth > 0) {
    if (at >= code.length) {
      const [asked] = code.slice(start).split(" ? ", 1);
      throw new Error(`The braces of ref={${asked} do not close before the code ends.`);
    }
    if (code[at] === "{") depth += 1;
    if (code[at] === "}") depth -= 1;
    at += 1;
  }
  return at - 1;
}

function withRefsInTheFormTheyHad(instrumented: string): string {
  const refs = [...instrumented.matchAll(refInACondition)].map(
    ({ 0: text, 1: isFunction, index }) => ({
      start: index + text.length,
      around: isFunction === undefined ? ["[", "]"] : ["(element) => (", ")(element)"],
    }),
  );
  return refs.reduceRight((code, { start, around: [before, after] }) => {
    const end = endOfBraces(code, start);
    return `${code.slice(0, start)}${before}${code.slice(start, end)}${after}${code.slice(end)}`;
  }, instrumented);
}

export function withQuestionsThatNeverChange(instrumented: string): string {
  const asked = new Map<string, string>();
  const code = withRefsInTheFormTheyHad(instrumented).replace(
    question,
    (call, ask: string, ids: string) => {
      const name = `${ask}_${ids.replaceAll(/\D+/g, "_")}`;
      asked.set(name, call);
      return `(${name} == 1)`;
    },
  );
  const questions = [...asked].map(
    ([name, call]) => `const ${name} = { valueOf: () => (${call} ? 1 : 0) };\n`,
  );
  return questions.join("") + code;
}
