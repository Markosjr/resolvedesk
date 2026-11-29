import { Controller, Get, Injectable, Query } from "@nestjs/common";
import { ApiTags } from "@nestjs/swagger";
import { ListaNotificacoesQuery } from "../dto";
import { PrismaNotificacaoRepository } from "./repository";

@Injectable()
export class NotificacoesService {
  constructor(private readonly repo: PrismaNotificacaoRepository) {}
  async notifications(q: ListaNotificacoesQuery) {
    const result = await this.repo.list(q.pagina, q.limite);
    return { ...result, pagina: q.pagina, limite: q.limite };
  }
}
@ApiTags("Notificações")
@Controller("api/v1/notificacoes")
export class NotificacoesController {
  constructor(private readonly service: NotificacoesService) {}
  @Get() list(@Query() q: ListaNotificacoesQuery) {
    return this.service.notifications(q);
  }
}
