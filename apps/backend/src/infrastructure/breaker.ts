export type BreakerState = "closed" | "open" | "half-open";
export class CircuitOpenError extends Error {
  constructor() {
    super("Cache circuit open");
  }
}

export class CacheBreaker {
  private failures = 0;
  private openedAt = 0;
  private probing = false;
  state: BreakerState = "closed";
  constructor(
    private readonly threshold = 5,
    private readonly cooldownMs = 15_000,
    private readonly now: () => number = Date.now,
    private readonly transition: (
      from: BreakerState,
      to: BreakerState,
    ) => void = () => {},
  ) {}
  private move(to: BreakerState) {
    if (this.state !== to) {
      const from = this.state;
      this.state = to;
      this.transition(from, to);
    }
  }
  async run<T>(operation: () => Promise<T>): Promise<T> {
    if (this.state === "open") {
      if (this.now() - this.openedAt < this.cooldownMs)
        throw new CircuitOpenError();
      this.move("half-open");
    }
    if (this.state === "half-open") {
      if (this.probing) throw new CircuitOpenError();
      this.probing = true;
    }
    try {
      const result = await operation();
      this.failures = 0;
      this.move("closed");
      return result;
    } catch (error) {
      this.failures++;
      if (this.state === "half-open" || this.failures >= this.threshold) {
        this.openedAt = this.now();
        this.move("open");
      }
      throw error;
    } finally {
      this.probing = false;
    }
  }
}
