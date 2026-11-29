const transient = new Set([
  "P1001",
  "P1002",
  "P1008",
  "P2024",
  "08006",
  "ECONNRESET",
  "ETIMEDOUT",
  "ECONNREFUSED",
]);
export function isTransient(error: unknown): boolean {
  const e = error as { code?: string; cause?: { code?: string } } | null;
  return (
    !!e && (transient.has(e.code ?? "") || transient.has(e.cause?.code ?? ""))
  );
}
export async function retryRead<T>(
  operation: () => Promise<T>,
  options: { budgetMs?: number; backoffMs?: number } = {},
): Promise<T> {
  const budget = options.budgetMs ?? 7000;
  const backoff = options.backoffMs ?? 100;
  const deadline = Date.now() + budget;
  let last: unknown;
  for (let attempt = 0; attempt < 3; attempt++) {
    const remaining = deadline - Date.now();
    if (remaining <= 0) break;
    let timer: NodeJS.Timeout | undefined;
    try {
      return await Promise.race([
        operation(),
        new Promise<never>((_, reject) => {
          timer = setTimeout(
            () =>
              reject(
                Object.assign(new Error("Read timeout"), { code: "ETIMEDOUT" }),
              ),
            remaining,
          );
          timer.unref();
        }),
      ]);
    } catch (error) {
      last = error;
      if (!isTransient(error) || attempt === 2) throw error;
      const wait = Math.min(
        backoff * 2 ** attempt,
        Math.max(0, deadline - Date.now()),
      );
      if (wait > 0) await new Promise((resolve) => setTimeout(resolve, wait));
    } finally {
      if (timer) clearTimeout(timer);
    }
  }
  throw last ?? new Error("Read budget exhausted");
}
