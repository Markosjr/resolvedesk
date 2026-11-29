import { Injectable } from "@nestjs/common";
import { Database } from "../infra";
import { Notificacao } from "../events";
import { retryRead } from "../infrastructure/retry";

export interface NotificacaoRepository {
  save(notification: Notificacao): Promise<void>;
  list(
    page: number,
    limit: number,
  ): Promise<{ items: unknown[]; total: number }>;
}
@Injectable()
export class PrismaNotificacaoRepository implements NotificacaoRepository {
  constructor(private readonly db: Database) {}
  async save(notification: Notificacao) {
    const e = notification.event;
    await this.db.notificacao.create({
      data: {
        eventId: e.eventId,
        chamadoId: e.chamadoId,
        tipo: e.type,
        mensagem: notification.mensagem,
      },
    });
  }
  async list(page: number, limit: number) {
    const [items, total] = await retryRead(() =>
      this.db.$transaction([
        this.db.notificacao.findMany({
          orderBy: [{ createdAt: "desc" }, { id: "desc" }],
          skip: (page - 1) * limit,
          take: limit,
        }),
        this.db.notificacao.count(),
      ]),
    );
    return { items, total };
  }
}
