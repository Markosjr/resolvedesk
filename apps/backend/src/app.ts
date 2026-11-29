import {
  Controller,
  Get,
  Global,
  Module,
  Res,
  ServiceUnavailableException,
} from "@nestjs/common";
import { Response } from "express";
import { Database, RedisInfra } from "./infra";
import { Metrics } from "./metrics";
import {
  ChamadosController,
  DashboardController,
} from "./atendimento/controllers";
import { ChamadosService } from "./atendimento/service";
import { PrismaChamadoRepository } from "./atendimento/repository";
import {
  NotificacoesController,
  NotificacoesService,
} from "./notificacoes/service";
import { PrismaNotificacaoRepository } from "./notificacoes/repository";
import { NotificacaoConsumer } from "./notificacoes/consumer";

@Controller()
class OperationsController {
  constructor(
    private readonly db: Database,
    private readonly redis: RedisInfra,
    private readonly metrics: Metrics,
  ) {}
  @Get("health/live") live() {
    return { status: "ok" };
  }
  @Get("health/ready") async ready() {
    try {
      await this.db.$queryRaw`SELECT 1`;
      return {
        status: "ready",
        database: "ok",
        redis: await this.redis.ping(),
      };
    } catch {
      throw new ServiceUnavailableException({
        status: "unavailable",
        database: "down",
      });
    }
  }
  @Get("metrics") async getMetrics(@Res() res: Response) {
    res
      .type(this.metrics.registry.contentType)
      .send(await this.metrics.registry.metrics());
  }
}
@Global()
@Module({
  providers: [Database, Metrics, RedisInfra],
  exports: [Database, Metrics, RedisInfra],
})
class InfrastructureModule {}
@Module({
  controllers: [ChamadosController, DashboardController],
  providers: [ChamadosService, PrismaChamadoRepository],
})
class AtendimentoModule {}
@Module({
  controllers: [NotificacoesController],
  providers: [
    NotificacoesService,
    PrismaNotificacaoRepository,
    NotificacaoConsumer,
  ],
})
class NotificacoesModule {}
@Module({ controllers: [OperationsController] })
class OperationsModule {}
@Module({
  imports: [
    InfrastructureModule,
    AtendimentoModule,
    NotificacoesModule,
    OperationsModule,
  ],
})
export class AppModule {}
