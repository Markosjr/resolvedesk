import {
  Injectable,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
} from "@nestjs/common";
import { PrismaClient } from "./generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import Redis from "ioredis";
import { Metrics } from "./metrics";
import { CacheBreaker } from "./infrastructure/breaker";
import { EventType, envelope } from "./events";

export const redisOptions = {
  lazyConnect: true,
  enableOfflineQueue: false,
  maxRetriesPerRequest: 0,
  retryStrategy: (attempt: number) => Math.min(attempt * 250, 2000),
  connectTimeout: 1000,
};

@Injectable()
export class Database
  extends PrismaClient
  implements OnModuleInit, OnModuleDestroy
{
  constructor() {
    if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL obrigatório");
    super({
      adapter: new PrismaPg({
        connectionString: process.env.DATABASE_URL,
        connectionTimeoutMillis: 3000,
        idleTimeoutMillis: 10000,
        statement_timeout: 3000,
        query_timeout: 3500,
      }),
      transactionOptions: { maxWait: 3000, timeout: 5000 },
    });
  }
  async onModuleInit() {
    await this.$connect();
  }
  async onModuleDestroy() {
    await this.$disconnect();
  }
}

export async function bounded<T>(
  promise: Promise<T>,
  timeoutMs: number,
): Promise<T> {
  let timer: NodeJS.Timeout | undefined;
  try {
    return await Promise.race([
      promise,
      new Promise<never>((_, reject) => {
        timer = setTimeout(
          () => reject(new Error("Operation timeout")),
          timeoutMs,
        );
        timer.unref();
      }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

@Injectable()
export class RedisInfra implements OnModuleInit, OnModuleDestroy {
  private readonly log = new Logger(RedisInfra.name);
  readonly client: Redis;
  private readonly timeout = Number(process.env.REDIS_TIMEOUT_MS || 300);
  private readonly breaker = new CacheBreaker(
    Number(process.env.REDIS_BREAKER_THRESHOLD || 5),
    Number(process.env.REDIS_BREAKER_COOLDOWN_MS || 15000),
    Date.now,
    (from, to) =>
      this.log.warn(
        JSON.stringify({
          kind: "cache_breaker_transition",
          from,
          to,
          at: new Date().toISOString(),
        }),
      ),
  );
  constructor(private readonly metrics: Metrics) {
    this.client = new Redis(
      process.env.REDIS_URL || "redis://localhost:6379",
      redisOptions,
    );
    this.client.on("error", (error) =>
      this.log.warn(
        JSON.stringify({
          kind: "redis_client_error",
          message: error.message,
          at: new Date().toISOString(),
        }),
      ),
    );
  }
  async onModuleInit() {
    await this.client.connect().catch((error) => this.log.warn(String(error)));
  }
  async onModuleDestroy() {
    this.client.disconnect();
  }
  private cacheOp<T>(operation: () => Promise<T>) {
    return this.breaker.run(() => bounded(operation(), this.timeout));
  }
  get(key: string) {
    return this.cacheOp(() => this.client.get(key));
  }
  set(key: string, value: string) {
    return this.cacheOp(() => this.client.set(key, value, "EX", 60));
  }
  async del(key: string) {
    try {
      await this.cacheOp(() => this.client.del(key));
      this.metrics.cache.inc({ result: "invalidation" });
      this.log.log(
        JSON.stringify({
          kind: "cache",
          result: "invalidation",
          key,
          at: new Date().toISOString(),
        }),
      );
    } catch (error) {
      this.metrics.cache.inc({ result: "fallback" });
      this.log.warn(
        JSON.stringify({
          kind: "cache",
          result: "fallback",
          key,
          message: String(error),
          at: new Date().toISOString(),
        }),
      );
    }
  }
  async ping() {
    try {
      await bounded(this.client.ping(), this.timeout);
      return "ok";
    } catch {
      return "degraded";
    }
  }
  async publish(
    type: EventType,
    chamadoId: string,
    titulo: string,
    correlationId: string,
  ) {
    const event = envelope(type, chamadoId, titulo, correlationId);
    try {
      await bounded(
        this.client.publish("resolvedesk:chamados", JSON.stringify(event)),
        this.timeout,
      );
      this.metrics.events.inc({ action: "publish", result: "success" });
      this.log.log(
        JSON.stringify({
          kind: "event_published",
          eventId: event.eventId,
          correlationId,
          type,
          at: new Date().toISOString(),
        }),
      );
    } catch (error) {
      this.metrics.events.inc({ action: "publish", result: "failure" });
      this.log.warn(
        JSON.stringify({
          kind: "event_publish_failed",
          eventId: event.eventId,
          correlationId,
          type,
          message: String(error),
          at: new Date().toISOString(),
        }),
      );
    }
  }
}
