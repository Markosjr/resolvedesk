import { ChamadosService } from "./service";
import { randomUUID } from "crypto";

const id = randomUUID();
const row = {
  id,
  titulo: "Chamado teste",
  descricao: "Descrição",
  solicitante: "Pessoa",
  categoria: "TI",
  prioridade: "MEDIA",
  status: "ABERTO",
  responsavel: null,
  version: 0,
};
function setup() {
  const repo = {
    find: jest.fn(async () => ({ ...row })),
    update: jest.fn(async (_id, _version, aggregate) => ({
      ...row,
      status: aggregate.status,
      prioridade: aggregate.prioridade,
      responsavel: aggregate.responsavel,
      version: 1,
    })),
    create: jest.fn(async () => row),
    history: jest.fn(),
    list: jest.fn(),
    countByStatus: jest.fn(async () => []),
  };
  const redis = {
    del: jest.fn(async () => {}),
    publish: jest.fn(async () => {}),
    get: jest.fn<Promise<string | null>, []>(async () => null),
    set: jest.fn(async () => {}),
  };
  const metrics = { cache: { inc: jest.fn() } };
  return {
    service: new ChamadosService(
      repo as never,
      redis as never,
      metrics as never,
    ),
    repo,
    redis,
    metrics,
  };
}
describe("ChamadosService", () => {
  it("cria agregado, invalida cache e publica evento com correlação", async () => {
    const { service, repo, redis } = setup();
    await service.create(
      {
        titulo: row.titulo,
        descricao: row.descricao,
        solicitante: row.solicitante,
        categoria: row.categoria,
        prioridade: row.prioridade,
      },
      "correlation-test",
    );
    expect(repo.create).toHaveBeenCalledTimes(1);
    expect(redis.del).toHaveBeenCalledTimes(1);
    expect(redis.publish).toHaveBeenCalledWith(
      "chamado.criado",
      id,
      row.titulo,
      "correlation-test",
    );
  });
  it("ignora update redundante sem escrita ou evento", async () => {
    const { service, repo, redis } = setup();
    await service.update(id, { status: "ABERTO" }, "request");
    expect(repo.update).not.toHaveBeenCalled();
    expect(redis.publish).not.toHaveBeenCalled();
  });
  it("publica RESOLVIDO somente em transição real", async () => {
    const { service, repo, redis } = setup();
    repo.find.mockResolvedValue({ ...row, status: "EM_ANDAMENTO" });
    await service.update(id, { status: "RESOLVIDO" }, "request");
    expect(repo.update).toHaveBeenCalledWith(
      id,
      0,
      expect.objectContaining({ status: "RESOLVIDO" }),
      expect.any(Array),
    );
    expect(redis.publish).toHaveBeenCalledWith(
      "chamado.resolvido",
      id,
      row.titulo,
      "request",
    );
  });
  it("recusa transição inválida sem persistir", async () => {
    const { service, repo } = setup();
    await expect(
      service.update(id, { status: "RESOLVIDO" }, "request"),
    ).rejects.toMatchObject({ status: 409 });
    expect(repo.update).not.toHaveBeenCalled();
  });
  it("descarta cache corrompido e recompõe do banco", async () => {
    const { service, redis, metrics } = setup();
    redis.get.mockResolvedValue("{corrompido");
    expect(await service.summary()).toMatchObject({ total: 0 });
    expect(metrics.cache.inc).toHaveBeenCalledWith({ result: "fallback" });
    expect(redis.set).toHaveBeenCalledTimes(1);
  });
});
