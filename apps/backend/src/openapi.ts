import "reflect-metadata";
import { NestFactory } from "@nestjs/core";
import { AppModule } from "./app";
import { setup } from "./bootstrap";
// A geração de schema instancia providers, mas não inicia conexões.
process.env.DATABASE_URL ??= "postgresql://localhost:5432/resolvedesk";
async function main() {
  const app = await NestFactory.create(AppModule, { logger: false });
  const doc = setup(app);
  process.stdout.write(JSON.stringify(doc, null, 2) + "\n");
  await app.close();
}
void main();
