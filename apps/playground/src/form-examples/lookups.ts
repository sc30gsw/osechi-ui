const answersAfter = 300;

export function answered<Answer>(answer: Answer, signal?: AbortSignal): Promise<Answer> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => resolve(answer), answersAfter);
    signal?.addEventListener("abort", () => {
      clearTimeout(timer);
      reject(signal.reason);
    });
  });
}

export const takenName = "tamago";

export function nameRefusal(name: string, signal?: AbortSignal): Promise<string | null> {
  return answered(name === takenName ? "That name is taken" : null, signal);
}
