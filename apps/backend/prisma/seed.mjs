import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const { PrismaClient } = require("../dist/generated/prisma/client.js");
const { PrismaPg } = require("@prisma/adapter-pg");
if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL obrigatório");
const db = new PrismaClient({
  adapter: new PrismaPg({
    connectionString: process.env.DATABASE_URL,
    connectionTimeoutMillis: 3000,
  }),
});
async function main() {
  const count = await db.chamado.count();
  if (count) {
    console.log("Seed não aplicado: banco já contém chamados.");
    return;
  }
  const exemplos = [
    [
      "Computador não inicia",
      "Equipamento não liga após atualização.",
      "Ana Silva",
      "TI",
      "ALTA",
    ],
    [
      "Lâmpada da sala 3",
      "Iluminação da sala precisa de revisão.",
      "Bruno Lima",
      "INFRAESTRUTURA",
      "MEDIA",
    ],
    [
      "Dúvida sobre formulário",
      "Orientação para preencher solicitação interna.",
      "Carla Souza",
      "ADMINISTRATIVO",
      "BAIXA",
    ],
  ];
  for (const [
    titulo,
    descricao,
    solicitante,
    categoria,
    prioridade,
  ] of exemplos) {
    await db.$transaction(async (tx) => {
      const c = await tx.chamado.create({
        data: { titulo, descricao, solicitante, categoria, prioridade },
      });
      await tx.historicoChamado.create({
        data: { chamadoId: c.id, campo: "status", valorNovo: "ABERTO" },
      });
    });
  }
  console.log("Seed sintético aplicado:", exemplos.length);
}
main().finally(() => db.$disconnect());
