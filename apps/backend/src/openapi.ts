import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app';
import { setup } from './bootstrap';
async function main(){const app=await NestFactory.create(AppModule,{logger:false});const doc=setup(app);process.stdout.write(JSON.stringify(doc,null,2)+'\n');await app.close();}void main();
