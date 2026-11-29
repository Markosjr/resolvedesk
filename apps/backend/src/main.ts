import "reflect-metadata";
import { NestFactory } from "@nestjs/core";
import { Logger } from "@nestjs/common";
import { Request, Response, NextFunction } from "express";
import { correlationId } from "./events";
import { AppModule } from "./app";
import { setup } from "./bootstrap";
import { Metrics } from "./metrics";
async function main() {
  if (
    process.env.NODE_ENV === "production" &&
    (!process.env.DATABASE_URL || !process.env.REDIS_URL)
  )
    throw new Error("DATABASE_URL e REDIS_URL obrigatórios");
  const app = await NestFactory.create(AppModule);
  app.enableShutdownHooks();
  const metrics = app.get(Metrics);
  const log = new Logger("HTTP");
  app.use((req: Request, res: Response, next: NextFunction) => {
    const start = process.hrtime.bigint();
    const id = correlationId(req.headers["x-request-id"]);
    req.headers["x-request-id"] = id;
    res.setHeader("x-request-id", id);
    res.on("finish", () => {
      const route = req.route?.path || "unmatched";
      const seconds = Number(process.hrtime.bigint() - start) / 1e9;
      metrics.requests.inc({
        method: req.method,
        route,
        status: res.statusCode,
      });
      metrics.duration.observe({ method: req.method, route }, seconds);
      log.log(
        JSON.stringify({
          requestId: id,
          method: req.method,
          route,
          status: res.statusCode,
          durationMs: Math.round(seconds * 1000),
          at: new Date().toISOString(),
        }),
      );
    });
    next();
  });
  setup(app);
  await app.listen(Number(process.env.PORT || 3000), "0.0.0.0");
}
void main();
