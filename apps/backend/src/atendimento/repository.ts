import { Injectable, ConflictException } from "@nestjs/common";
import { Prisma } from "../generated/prisma/client";
import { Chamado, HistoricoChamado, ChamadoFields } from "../domain";
import { Database } from "../infra";
import { retryRead } from "../infrastructure/retry";

export interface ChamadoRepository {
  create(chamado: Chamado): Promise<ChamadoFields>;
  update(
    id: string,
    expectedVersion: number,
    chamado: Chamado,
    changes: HistoricoChamado[],
  ): Promise<ChamadoFields>;
  find(id: string): Promise<ChamadoFields | null>;
  history(id: string): Promise<unknown[]>;
  list(
    where: Prisma.ChamadoWhereInput,
    page: number,
    limit: number,
  ): Promise<{ items: ChamadoFields[]; total: number }>;
  countByStatus(): Promise<{ status: string; count: number }[]>;
}

@Injectable()
export class PrismaChamadoRepository implements ChamadoRepository {
  constructor(private readonly db: Database) {}

  async create(chamado: Chamado) {
    return this.db.$transaction(async (tx) => {
      const created = await tx.chamado.create({
        data: {
          titulo: chamado.titulo,
          descricao: chamado.descricao,
          solicitante: chamado.solicitante,
          categoria: chamado.categoria,
          prioridade: chamado.prioridade,
        },
      });
      await tx.historicoChamado.create({
        data: { chamadoId: created.id, campo: "status", valorNovo: "ABERTO" },
      });
      return created;
    });
  }

  async update(
    id: string,
    expectedVersion: number,
    chamado: Chamado,
    changes: HistoricoChamado[],
  ) {
    return this.db.$transaction(async (tx) => {
      const result = await tx.chamado.updateMany({
        where: { id, version: expectedVersion },
        data: {
          status: chamado.status,
          prioridade: chamado.prioridade,
          responsavel: chamado.responsavel,
          version: { increment: 1 },
        },
      });
      if (result.count !== 1)
        throw new ConflictException("Chamado alterado por outra operação");
      await tx.historicoChamado.createMany({
        data: changes.map((change) => ({
          chamadoId: id,
          campo: change.campo,
          valorAnterior: change.valorAnterior,
          valorNovo: change.valorNovo,
        })),
      });
      return tx.chamado.findUniqueOrThrow({ where: { id } });
    });
  }

  find(id: string) {
    return retryRead(() => this.db.chamado.findUnique({ where: { id } }));
  }
  history(id: string) {
    return retryRead(() =>
      this.db.historicoChamado.findMany({
        where: { chamadoId: id },
        orderBy: [{ createdAt: "asc" }, { id: "asc" }],
      }),
    );
  }
  async list(where: Prisma.ChamadoWhereInput, page: number, limit: number) {
    const [items, total] = await retryRead(() =>
      this.db.$transaction([
        this.db.chamado.findMany({
          where,
          orderBy: [{ createdAt: "desc" }, { id: "desc" }],
          skip: (page - 1) * limit,
          take: limit,
        }),
        this.db.chamado.count({ where }),
      ]),
    );
    return { items, total };
  }
  async countByStatus() {
    const rows = await retryRead(() =>
      this.db.chamado.groupBy({ by: ["status"], _count: { _all: true } }),
    );
    return rows.map((row) => ({ status: row.status, count: row._count._all }));
  }
}
