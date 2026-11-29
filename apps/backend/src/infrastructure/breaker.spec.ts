import { CacheBreaker, CircuitOpenError } from "./breaker";

describe("CacheBreaker", () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());
  it("abre após 5 falhas, admite uma prova e recupera", async () => {
    const transitions: string[] = [];
    const breaker = new CacheBreaker(5, 15000, Date.now, (from, to) =>
      transitions.push(`${from}:${to}`),
    );
    for (let n = 0; n < 5; n++)
      await expect(
        breaker.run(async () => {
          throw new Error("redis");
        }),
      ).rejects.toThrow("redis");
    expect(breaker.state).toBe("open");
    await expect(breaker.run(async () => "x")).rejects.toBeInstanceOf(
      CircuitOpenError,
    );
    jest.advanceTimersByTime(15000);
    let release!: (value: string) => void;
    const probe = breaker.run(
      () =>
        new Promise<string>((resolve) => {
          release = resolve;
        }),
    );
    expect(breaker.state).toBe("half-open");
    await expect(breaker.run(async () => "second")).rejects.toBeInstanceOf(
      CircuitOpenError,
    );
    release("ok");
    await expect(probe).resolves.toBe("ok");
    expect(breaker.state).toBe("closed");
    expect(transitions).toEqual([
      "closed:open",
      "open:half-open",
      "half-open:closed",
    ]);
  });
  it("reabre após falha da prova", async () => {
    const breaker = new CacheBreaker(1, 15000);
    await expect(
      breaker.run(async () => {
        throw Error("fail");
      }),
    ).rejects.toThrow();
    jest.advanceTimersByTime(15000);
    await expect(
      breaker.run(async () => {
        throw Error("again");
      }),
    ).rejects.toThrow();
    expect(breaker.state).toBe("open");
  });
});
