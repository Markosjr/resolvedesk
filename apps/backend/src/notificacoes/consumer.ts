import {
  Injectable,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
} from "@nestjs/common";
import Redis from "ioredis";
import { Notificacao, validateEnvelope } from "../events";
import { redisOptions } from "../infra";
import { Metrics } from "../metrics";
import { PrismaNotificacaoRepository } from "./repository";

@Injectable()
export class NotificacaoConsumer implements OnModuleInit, OnModuleDestroy {
  private readonly log = new Logger(NotificacaoConsumer.name);
  private readonly subscriber: Redis;
  constructor(
    private readonly repo: PrismaNotificacaoRepository,
    private readonly metrics: Metrics,
  ) {
    this.subscriber = new Redis(
      process.env.REDIS_URL || "redis://localhost:6379",
      redisOptions,
    );
    this.subscriber.on("error", (error) =>
      this.log.warn(
        JSON.stringify({
          kind: "subscriber_error",
          message: error.message,
          at: new Date().toISOString(),
        }),
      ),
    );
    this.subscriber.on("ready", () => {
      void this.subscriber
        .subscribe("resolvedesk:chamados")
        .catch((error) => this.log.error(String(error)));
    });
    this.subscriber.on("message", (_channel, raw) => {
      void this.consume(raw);
    });
  }
  async onModuleInit() {
    await this.subscriber
      .connect()
      .catch((error) => this.log.warn(String(error)));
  }
  async onModuleDestroy() {
    this.subscriber.disconnect();
  }
  async consume(raw: string) {
    let notification: Notificacao;
    try {
      notification = new Notificacao(validateEnvelope(JSON.parse(raw)));
    } catch {
      this.metrics.events.inc({ action: "consume", result: "invalid" });
      this.log.warn(
        JSON.stringify({ kind: "event_invalid", at: new Date().toISOString() }),
      );
      return;
    }
    const { event } = notification;
    const started = Date.now();
    this.log.log(
      JSON.stringify({
        kind: "event_received",
        eventId: event.eventId,
        correlationId: event.correlationId,
        occurredAt: event.occurredAt,
        at: new Date().toISOString(),
      }),
    );
    try {
      await this.repo.save(notification);
      this.metrics.events.inc({ action: "consume", result: "success" });
      this.metrics.eventPersistDuration.observe((Date.now() - started) / 1000);
      this.log.log(
        JSON.stringify({
          kind: "event_persisted",
          eventId: event.eventId,
          correlationId: event.correlationId,
          at: new Date().toISOString(),
        }),
      );
    } catch (error) {
      if ((error as { code?: string }).code === "P2002") {
        this.metrics.events.inc({ action: "consume", result: "duplicate" });
        this.log.log(
          JSON.stringify({
            kind: "event_duplicate",
            eventId: event.eventId,
            correlationId: event.correlationId,
            at: new Date().toISOString(),
          }),
        );
        return;
      }
      this.metrics.events.inc({ action: "consume", result: "failure" });
      this.log.error(
        JSON.stringify({
          kind: "event_persist_failed",
          eventId: event.eventId,
          correlationId: event.correlationId,
          message: String(error),
          at: new Date().toISOString(),
        }),
      );
    }
  }
}
