const question = /\b(stry(?:MutAct|Cov)_\w+)\(("\d+"(?:, "\d+")*)\)(?!;)/g;

export function withQuestionsThatNeverChange(instrumented: string): string {
  const asked = new Map<string, string>();
  const code = instrumented.replace(question, (call, ask: string, ids: string) => {
    const name = `${ask}_${ids.replaceAll(/\D+/g, "_")}`;
    asked.set(name, call);
    return `(${name} == 1)`;
  });
  const questions = [...asked].map(
    ([name, call]) => `const ${name} = { valueOf: () => (${call} ? 1 : 0) };\n`,
  );
  return questions.join("") + code;
}
