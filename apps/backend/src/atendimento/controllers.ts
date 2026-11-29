import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Query,
  Req,
} from "@nestjs/common";
import { ApiTags } from "@nestjs/swagger";
import { Request } from "express";
import { correlationId } from "../events";
import {
  AtualizarChamadoDto,
  CriarChamadoDto,
  ListaChamadosQuery,
} from "../dto";
import { ChamadosService } from "./service";

@ApiTags("Chamados")
@Controller("api/v1/chamados")
export class ChamadosController {
  constructor(private readonly service: ChamadosService) {}
  @Post() create(@Body() dto: CriarChamadoDto, @Req() req: Request) {
    return this.service.create(dto, correlationId(req.headers["x-request-id"]));
  }
  @Get() list(@Query() q: ListaChamadosQuery) {
    return this.service.list(q);
  }
  @Get(":id") get(@Param("id") id: string) {
    return this.service.get(id);
  }
  @Patch(":id") update(
    @Param("id") id: string,
    @Body() dto: AtualizarChamadoDto,
    @Req() req: Request,
  ) {
    return this.service.update(
      id,
      dto,
      correlationId(req.headers["x-request-id"]),
    );
  }
  @Get(":id/historico") history(@Param("id") id: string) {
    return this.service.history(id);
  }
}
@ApiTags("Dashboard")
@Controller("api/v1/dashboard")
export class DashboardController {
  constructor(private readonly service: ChamadosService) {}
  @Get("resumo") summary() {
    return this.service.summary();
  }
}
