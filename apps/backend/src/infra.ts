import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';
import Redis from 'ioredis';
import { randomUUID } from 'crypto';
import { Metrics } from './metrics';
@Injectable()
export class Database extends PrismaClient implements OnModuleInit,OnModuleDestroy {
 async onModuleInit(){await this.$connect();}
 async onModuleDestroy(){await this.$disconnect();}
}
type EventType='chamado.criado'|'chamado.atualizado'|'chamado.resolvido';
type Envelope={eventId:string;type:EventType;schemaVersion:1;occurredAt:string;chamadoId:string;correlationId:string;titulo:string};
@Injectable()
export class RedisInfra implements OnModuleInit,OnModuleDestroy {
 private readonly log=new Logger(RedisInfra.name);
 readonly client:Redis;
 private readonly subscriber:Redis;
 private failures=0; private openedAt=0; private halfOpen=false;
 private readonly timeout=Number(process.env.REDIS_TIMEOUT_MS||300);
 constructor(private db:Database,private metrics:Metrics){
  const options={lazyConnect:true,enableOfflineQueue:false,maxRetriesPerRequest:0,retryStrategy:(attempt:number)=>Math.min(attempt*250,2000),connectTimeout:1000};
  const url=process.env.REDIS_URL||'redis://localhost:6379';
  this.client=new Redis(url,options);this.subscriber=new Redis(url,options);
  this.client.on('error',e=>this.log.warn(JSON.stringify({kind:'redis_client_error',message:e.message})));
  this.subscriber.on('error',e=>this.log.warn(JSON.stringify({kind:'redis_subscriber_error',message:e.message})));
  this.subscriber.on('ready',()=>{void this.subscriber.subscribe('resolvedesk:chamados').catch(e=>this.log.error(e));});
  this.subscriber.on('message',(_channel,raw)=>{void this.consume(raw);});
 }
 async onModuleInit(){await Promise.allSettled([this.client.connect(),this.subscriber.connect()]);}
 async onModuleDestroy(){this.client.disconnect();this.subscriber.disconnect();}
 private async bounded<T>(p:Promise<T>):Promise<T>{let timer:NodeJS.Timeout|undefined;try{return await Promise.race([p,new Promise<never>((_,reject)=>{timer=setTimeout(()=>reject(new Error('Redis timeout')),this.timeout);timer.unref();})]);}finally{if(timer)clearTimeout(timer);}}
 private async cacheOp<T>(operation:()=>Promise<T>):Promise<T>{
  if(this.openedAt){if(Date.now()-this.openedAt<15000||this.halfOpen)throw new Error('Cache circuit open');this.halfOpen=true;}
  try{const result=await this.bounded(operation());this.failures=0;this.openedAt=0;this.halfOpen=false;return result;}
  catch(e){this.failures++;if(this.failures>=5)this.openedAt=Date.now();this.halfOpen=false;throw e;}
 }
 async get(key:string){return this.cacheOp(()=>this.client.get(key));}
 async set(key:string,value:string){return this.cacheOp(()=>this.client.set(key,value,'EX',60));}
 async del(key:string){try{await this.cacheOp(()=>this.client.del(key));this.metrics.cache.inc({result:'invalidation'});}catch(e){this.metrics.cache.inc({result:'fallback'});this.log.warn(JSON.stringify({kind:'cache_invalidation_failed',message:String(e)}));}}
 async ping(){try{await this.bounded(this.client.ping());return 'ok';}catch{return 'degraded';}}
 async publish(type:EventType,chamadoId:string,titulo:string,correlationId:string){const payload:Envelope={eventId:randomUUID(),type,schemaVersion:1,occurredAt:new Date().toISOString(),chamadoId,correlationId,titulo};try{await this.bounded(this.client.publish('resolvedesk:chamados',JSON.stringify(payload)));this.metrics.events.inc({action:'publish',result:'success'});this.log.log(JSON.stringify({kind:'published',eventId:payload.eventId,type,correlationId}));}catch(e){this.metrics.events.inc({action:'publish',result:'failure'});this.log.warn(JSON.stringify({kind:'publish_failed',eventId:payload.eventId,correlationId,message:String(e)}));}}
 private async consume(raw:string){let event:Envelope;try{event=JSON.parse(raw);if(!event||event.schemaVersion!==1||!['chamado.criado','chamado.atualizado','chamado.resolvido'].includes(event.type)||!isUuid(event.eventId)||!isUuid(event.chamadoId)||typeof event.correlationId!=='string'||event.correlationId.length>80||typeof event.titulo!=='string'||event.titulo.length>120||!Number.isFinite(Date.parse(event.occurredAt)))throw new Error('Invalid envelope');}catch{this.metrics.events.inc({action:'consume',result:'invalid'});return;}
  try{await this.db.notificacao.create({data:{eventId:event.eventId,chamadoId:event.chamadoId,tipo:event.type,mensagem:`${event.type==='chamado.criado'?'Novo chamado':event.type==='chamado.resolvido'?'Chamado resolvido':'Chamado atualizado'}: ${event.titulo}`}});this.metrics.events.inc({action:'consume',result:'success'});this.log.log(JSON.stringify({kind:'consumed',eventId:event.eventId,correlationId:event.correlationId}));}catch(e){if((e as {code?:string}).code==='P2002')return;this.metrics.events.inc({action:'consume',result:'failure'});this.log.error(JSON.stringify({kind:'consume_failed',eventId:event.eventId,message:String(e)}));}
 }
}
export function isUuid(value:string){return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);}
