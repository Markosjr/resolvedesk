import { BadRequestException, ConflictException, Controller, Logger, Get, Global, Injectable, Module, NotFoundException, Param, Patch, Post, Body, Query, Req, Res, ServiceUnavailableException } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Prisma } from '@prisma/client';
import { Request, Response } from 'express';
import { randomUUID } from 'crypto';
import { Database, RedisInfra, isUuid } from './infra';
import { Metrics } from './metrics';
import { AtualizarChamadoDto, CriarChamadoDto, ListaChamadosQuery, ListaNotificacoesQuery } from './dto';
import { Status, StatusVO, PrioridadeVO } from './domain';
const key='dashboard:summary:v1';
function idCheck(id:string){if(!isUuid(id))throw new BadRequestException('ID inválido');return id;}
@Injectable()
export class ChamadosService {
 private readonly log=new Logger(ChamadosService.name);
 constructor(private db:Database,private redis:RedisInfra,private metrics:Metrics){}
 async create(dto:CriarChamadoDto,correlationId:string){PrioridadeVO.validar(dto.prioridade);const chamado=await this.db.$transaction(async tx=>{const c=await tx.chamado.create({data:dto});await tx.historicoChamado.create({data:{chamadoId:c.id,campo:'status',valorAnterior:null,valorNovo:'ABERTO'}});return c;});await this.redis.del(key);await this.redis.publish('chamado.criado',chamado.id,chamado.titulo,correlationId);return chamado;}
 async list(q:ListaChamadosQuery){const where:Prisma.ChamadoWhereInput={...(q.busca?{titulo:{contains:q.busca,mode:'insensitive'}}:{}),...(q.status?{status:q.status}:{}),...(q.prioridade?{prioridade:q.prioridade}:{})};const [items,total]=await this.db.$transaction([this.db.chamado.findMany({where,orderBy:[{createdAt:'desc'},{id:'desc'}],skip:(q.pagina-1)*q.limite,take:q.limite}),this.db.chamado.count({where})]);return {items,total,pagina:q.pagina,limite:q.limite};}
 async get(id:string){const c=await this.db.chamado.findUnique({where:{id:idCheck(id)}});if(!c)throw new NotFoundException('Chamado não encontrado');return c;}
 async history(id:string){await this.get(id);return this.db.historicoChamado.findMany({where:{chamadoId:id},orderBy:[{createdAt:'asc'},{id:'asc'}]});}
 async update(id:string,dto:AtualizarChamadoDto,correlationId:string){idCheck(id);if(dto.prioridade!==undefined)PrioridadeVO.validar(dto.prioridade);if(!Object.keys(dto).length)throw new BadRequestException('Informe uma alteração');const result=await this.db.$transaction(async tx=>{const current=await tx.chamado.findUnique({where:{id}});if(!current)throw new NotFoundException('Chamado não encontrado');const changes:{campo:string;valorAnterior:string|null;valorNovo:string|null}[]=[];if(dto.status!==undefined&&StatusVO.transicao(current.status as Status,dto.status as Status))changes.push({campo:'status',valorAnterior:current.status,valorNovo:dto.status});if(dto.prioridade!==undefined&&dto.prioridade!==current.prioridade)changes.push({campo:'prioridade',valorAnterior:current.prioridade,valorNovo:dto.prioridade});if(dto.responsavel!==undefined&&dto.responsavel!==current.responsavel)changes.push({campo:'responsavel',valorAnterior:current.responsavel,valorNovo:dto.responsavel??null});if(!changes.length)return {chamado:current,changed:false};const updated=await tx.chamado.updateMany({where:{id,version:current.version},data:{...(dto.status!==undefined?{status:dto.status}:{}),...(dto.prioridade!==undefined?{prioridade:dto.prioridade}:{}),...(dto.responsavel!==undefined?{responsavel:dto.responsavel}:{}),version:{increment:1}}});if(updated.count!==1)throw new ConflictException('Chamado alterado por outra operação');await tx.historicoChamado.createMany({data:changes.map(change=>({...change,chamadoId:id}))});return {chamado:(await tx.chamado.findUniqueOrThrow({where:{id}})),changed:true};});if(result.changed){await this.redis.del(key);await this.redis.publish(dto.status==='RESOLVIDO'?'chamado.resolvido':'chamado.atualizado',id,result.chamado.titulo,correlationId);}return result.chamado;}
 async summary(){try{const cached=await this.redis.get(key);if(cached){this.metrics.cache.inc({result:'hit'});this.log.log(JSON.stringify({kind:'cache',result:'hit'}));return JSON.parse(cached);}}catch{this.metrics.cache.inc({result:'fallback'});this.log.warn(JSON.stringify({kind:'cache',result:'fallback'}));}this.metrics.cache.inc({result:'miss'});this.log.log(JSON.stringify({kind:'cache',result:'miss'}));const rows=await this.db.chamado.groupBy({by:['status'],_count:{_all:true}});const porStatus={ABERTO:0,EM_ANDAMENTO:0,RESOLVIDO:0,CANCELADO:0};for(const row of rows)porStatus[row.status as keyof typeof porStatus]=row._count._all;const summary={total:Object.values(porStatus).reduce((a,b)=>a+b,0),porStatus};try{await this.redis.set(key,JSON.stringify(summary));}catch{this.metrics.cache.inc({result:'fallback'});this.log.warn(JSON.stringify({kind:'cache',result:'fallback'}));}return summary;}

}
@Injectable()
export class NotificacoesService {constructor(private db:Database){} async notifications(q:ListaNotificacoesQuery){const [items,total]=await this.db.$transaction([this.db.notificacao.findMany({orderBy:[{createdAt:'desc'},{id:'desc'}],skip:(q.pagina-1)*q.limite,take:q.limite}),this.db.notificacao.count()]);return {items,total,pagina:q.pagina,limite:q.limite};}
}
@ApiTags('Chamados') @Controller('api/v1/chamados')
export class ChamadosController {constructor(private service:ChamadosService){}
 @Post() create(@Body() dto:CriarChamadoDto,@Req() req:Request){return this.service.create(dto,String(req.headers['x-request-id']||randomUUID()));}
 @Get() list(@Query() q:ListaChamadosQuery){return this.service.list(q);}
 @Get(':id') get(@Param('id') id:string){return this.service.get(id);}
 @Patch(':id') update(@Param('id') id:string,@Body() dto:AtualizarChamadoDto,@Req() req:Request){return this.service.update(id,dto,String(req.headers['x-request-id']||randomUUID()));}
 @Get(':id/historico') history(@Param('id') id:string){return this.service.history(id);}
}
@ApiTags('Dashboard') @Controller('api/v1/dashboard')
export class DashboardController {constructor(private service:ChamadosService){} @Get('resumo') summary(){return this.service.summary();}}
@ApiTags('Notificações') @Controller('api/v1/notificacoes')
export class NotificacoesController {constructor(private service:NotificacoesService){} @Get() list(@Query() q:ListaNotificacoesQuery){return this.service.notifications(q);}}
@Controller() export class OperationsController {constructor(private db:Database,private redis:RedisInfra,private metrics:Metrics){}
 @Get('health/live') live(){return {status:'ok'};}
 @Get('health/ready') async ready(){try{await this.db.$queryRaw`SELECT 1`;return {status:'ready',database:'ok',redis:await this.redis.ping()};}catch{throw new ServiceUnavailableException({status:'unavailable',database:'down'});}}
 @Get('metrics') async getMetrics(@Res() res:Response){res.type(this.metrics.registry.contentType).send(await this.metrics.registry.metrics());}
}
@Global() @Module({providers:[Database,Metrics,RedisInfra],exports:[Database,Metrics,RedisInfra]}) class InfrastructureModule {}
@Module({controllers:[ChamadosController,DashboardController],providers:[ChamadosService]}) class AtendimentoModule {}
@Module({controllers:[NotificacoesController],providers:[NotificacoesService]}) class NotificacoesModule {}
@Module({controllers:[OperationsController]}) class OperationsModule {}
@Module({imports:[InfrastructureModule,AtendimentoModule,NotificacoesModule,OperationsModule]}) export class AppModule {}
