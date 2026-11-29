import {
  BadRequestException,
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
} from "@nestjs/common";
import { Prisma } from "../generated/prisma/client";
import { Chamado, DomainError } from "../domain";
import { RedisInfra } from "../infra";
import { Metrics } from "../metrics";
import { isUuid } from "../events";
import {
  AtualizarChamadoDto,
  CriarChamadoDto,
  ListaChamadosQuery,
} from "../dto";
import { PrismaChamadoRepository } from "./repository";

const cacheKey = "dashboard:summary:v1";
function checkedId(id: string) {
  if (!isUuid(id)) throw new BadRequestException("ID inválido");
  return id;
}
function translate(error: unknown): never {
  if (error instanceof DomainError) {
    if (error.kind === "conflict") throw new ConflictException(error.message);
    throw new BadRequestException(error.message);
  }
  throw error;
}

@Injectable()
export class ChamadosService {
  private readonly log = new Logger(ChamadosService.name);
  constructor(
    private readonly repo: PrismaChamadoRepository,
    private readonly redis: RedisInfra,
    private readonly metrics: Metrics,
  ) {}

  async create(dto: CriarChamadoDto, requestId: string) {
    let chamado: Chamado;
    try {
      chamado = new Chamado(dto);
    } catch (error) {
      translate(error);
    }
    const created = await this.repo.create(chamado);
    await this.redis.del(cacheKey);
    await this.redis.publish(
      "chamado.criado",
      created.id!,
      created.titulo,
      requestId,
    );
    return created;
  }

  async list(q: ListaChamadosQuery) {
    const where: Prisma.ChamadoWhereInput = {
      ...(q.busca
        ? { titulo: { contains: q.busca, mode: "insensitive" } }
        : {}),
      ...(q.status ? { status: q.status } : {}),
      ...(q.prioridade ? { prioridade: q.prioridade } : {}),
    };
    const result = await this.repo.list(where, q.pagina, q.limite);
    return { ...result, pagina: q.pagina, limite: q.limite };
  }

  async get(id: string) {
    const chamado = await this.repo.find(checkedId(id));
    if (!chamado) throw new NotFoundException("Chamado não encontrado");
    return chamado;
  }
  async history(id: string) {
    await this.get(id);
    return this.repo.history(id);
  }

  async update(id: string, dto: AtualizarChamadoDto, requestId: string) {
    checkedId(id);
    const current = await this.get(id);
    let aggregate: Chamado;
    let changes;
    try {
      aggregate = new Chamado(current);
      changes = aggregate.alterar(dto);
    } catch (error) {
      translate(error);
    }
    if (!changes.length) return current;
    const updated = await this.repo.update(
      id,
      current.version,
      aggregate,
      changes,
    );
    await this.redis.del(cacheKey);
    await this.redis.publish(
      changes.some(
        (change) =>
          change.campo === "status" && change.valorNovo === "RESOLVIDO",
      )
        ? "chamado.resolvido"
        : "chamado.atualizado",
      id,
      updated.titulo,
      requestId,
    );
    return updated;
  }

  async summary() {
    try {
      const cached = await this.redis.get(cacheKey);
      if (cached) {
        const parsed: unknown = JSON.parse(cached);
        if (!isSummary(parsed)) throw new Error("Cache corrompido");
        this.metrics.cache.inc({ result: "hit" });
        this.log.log(
          JSON.stringify({
            kind: "cache",
            result: "hit",
            at: new Date().toISOString(),
          }),
        );
        return parsed;
      }
    } catch (error) {
      this.metrics.cache.inc({ result: "fallback" });
      this.log.warn(
        JSON.stringify({
          kind: "cache",
          result: "fallback",
          at: new Date().toISOString(),
          message: String(error),
        }),
      );
    }
    this.metrics.cache.inc({ result: "miss" });
    this.log.log(
      JSON.stringify({
        kind: "cache",
        result: "miss",
        at: new Date().toISOString(),
      }),
    );
    const rows = await this.repo.countByStatus();
    const porStatus: Record<string, number> = {
      ABERTO: 0,
      EM_ANDAMENTO: 0,
      RESOLVIDO: 0,
      CANCELADO: 0,
    };
    for (const row of rows)
      if (row.status in porStatus) porStatus[row.status] = row.count;
    const summary = {
      total: Object.values(porStatus).reduce((sum, n) => sum + n, 0),
      porStatus,
    };
    try {
      await this.redis.set(cacheKey, JSON.stringify(summary));
    } catch (error) {
      this.metrics.cache.inc({ result: "fallback" });
      this.log.warn(
        JSON.stringify({
          kind: "cache",
          result: "fallback",
          at: new Date().toISOString(),
          message: String(error),
        }),
      );
    }
    return summary;
  }
}
function isSummary(
  value: unknown,
): value is { total: number; porStatus: Record<string, number> } {
  if (!value || typeof value !== "object") return false;
  const v = value as { total?: unknown; porStatus?: Record<string, unknown> };
  return (
    Number.isSafeInteger(v.total) &&
    !!v.porStatus &&
    ["ABERTO", "EM_ANDAMENTO", "RESOLVIDO", "CANCELADO"].every((s) =>
      Number.isSafeInteger(v.porStatus?.[s]),
    )
  );
}
