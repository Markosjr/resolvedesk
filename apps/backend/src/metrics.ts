import { Injectable } from "@nestjs/common";
import {
  Counter,
  Histogram,
  Registry,
  collectDefaultMetrics,
} from "prom-client";
@Injectable()
export class Metrics {
  readonly registry = new Registry();
  readonly requests = new Counter({
    name: "resolvedesk_http_requests_total",
    help: "HTTP requests",
    labelNames: ["method", "route", "status"],
    registers: [this.registry],
  });
  readonly duration = new Histogram({
    name: "resolvedesk_http_duration_seconds",
    help: "HTTP duration",
    labelNames: ["method", "route"],
    registers: [this.registry],
  });
  readonly eventPersistDuration = new Histogram({
    name: "resolvedesk_event_persist_duration_seconds",
    help: "Latency from receipt to persistence",
    registers: [this.registry],
  });
  readonly cache = new Counter({
    name: "resolvedesk_cache_total",
    help: "Cache operations",
    labelNames: ["result"],
    registers: [this.registry],
  });
  readonly events = new Counter({
    name: "resolvedesk_events_total",
    help: "Event operations",
    labelNames: ["action", "result"],
    registers: [this.registry],
  });
  constructor() {
    collectDefaultMetrics({ register: this.registry });
  }
}
