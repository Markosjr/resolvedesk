import {
  Chamado,
  DomainError,
  HistoricoChamado,
  PrioridadeVO,
  StatusVO,
  categorias,
  prioridades,
  statuses,
} from "./domain";
import { Notificacao, envelope, validateEnvelope } from "./events";
import { randomUUID } from "crypto";

const valid = () => ({
  titulo: "Impressora parada",
  descricao: "Não imprime",
  solicitante: "Pessoa Teste",
  categoria: "TI",
  prioridade: "MEDIA",
});

describe("StatusVO: matriz completa", () => {
  const allowed = new Set([
    "ABERTO:EM_ANDAMENTO",
    "ABERTO:CANCELADO",
    "EM_ANDAMENTO:RESOLVIDO",
    "EM_ANDAMENTO:CANCELADO",
    "RESOLVIDO:ABERTO",
  ]);
  it.each(
    statuses.flatMap((from) => statuses.map((to) => [from, to] as const)),
  )("%s -> %s", (from, to) => {
    if (from === to) expect(StatusVO.transicao(from, to)).toBe(false);
    else if (allowed.has(`${from}:${to}`))
      expect(StatusVO.transicao(from, to)).toBe(true);
    else expect(() => StatusVO.transicao(from, to)).toThrow(DomainError);
  });
  it("recusa status desconhecido", () =>
    expect(() => StatusVO.validar("PENDENTE")).toThrow());
});

describe("Chamado agregado", () => {
  it.each(prioridades)("aceita prioridade %s", (p) =>
    expect(PrioridadeVO.validar(p)).toBe(p),
  );
  it.each(categorias)("aceita categoria %s", (c) =>
    expect(new Chamado({ ...valid(), categoria: c }).categoria).toBe(c),
  );
  it.each(["titulo", "descricao", "solicitante"] as const)(
    "recusa campo obrigatório %s",
    (key) => {
      expect(() => new Chamado({ ...valid(), [key]: "" })).toThrow();
      expect(() => new Chamado({ ...valid(), [key]: "   " })).toThrow();
      expect(() => new Chamado({ ...valid(), [key]: undefined })).toThrow();
    },
  );
  it.each([
    ["titulo", 121],
    ["descricao", 2001],
    ["solicitante", 121],
  ] as const)("recusa limite %s", (key, size) => {
    expect(
      () => new Chamado({ ...valid(), [key]: "x".repeat(size) }),
    ).toThrow();
  });
  it("recusa categoria e prioridade inválidas", () => {
    expect(() => new Chamado({ ...valid(), categoria: "INVALIDA" })).toThrow();
    expect(() => new Chamado({ ...valid(), prioridade: "URGENTE" })).toThrow();
  });
  it("registra mudanças e ignora repetição e undefined", () => {
    const chamado = new Chamado(valid());
    expect(
      chamado.alterar({ status: undefined, responsavel: undefined }),
    ).toEqual([]);
    expect(chamado.alterar({ status: "ABERTO", prioridade: "MEDIA" })).toEqual(
      [],
    );
    const changes = chamado.alterar({
      status: "EM_ANDAMENTO",
      prioridade: "ALTA",
      responsavel: "Técnico",
    });
    expect(changes.map((x) => x.campo)).toEqual([
      "status",
      "prioridade",
      "responsavel",
    ]);
    expect(chamado.status).toBe("EM_ANDAMENTO");
    expect(chamado.responsavel).toBe("Técnico");
    expect(chamado.alterar({ responsavel: null })[0].valorNovo).toBeNull();
  });
  it("recusa responsável inválido e atualização vazia", () => {
    const chamado = new Chamado(valid());
    expect(() => chamado.alterar({})).toThrow();
    expect(() => chamado.alterar({ responsavel: " " })).toThrow();
    expect(() => chamado.alterar({ responsavel: "x".repeat(121) })).toThrow();
  });
  it("não deixa mudança parcial quando transição falha", () => {
    const chamado = new Chamado(valid());
    expect(() =>
      chamado.alterar({ status: "RESOLVIDO", prioridade: "ALTA" }),
    ).toThrow();
    expect(chamado.prioridade).toBe("MEDIA");
  });
  it("recusa histórico redundante e versão inválida", () => {
    expect(() => new HistoricoChamado("status", "ABERTO", "ABERTO")).toThrow();
    expect(() => new Chamado({ ...valid(), version: -1 })).toThrow();
  });
});

describe("Notificação e contrato de evento", () => {
  it("valida envelope e mensagem", () => {
    const e = envelope(
      "chamado.resolvido",
      randomUUID(),
      "Título",
      randomUUID(),
    );
    expect(new Notificacao(e).mensagem).toBe("Chamado resolvido: Título");
    expect(() =>
      validateEnvelope({ ...e, correlationId: "inválido" }),
    ).toThrow();
    expect(() => validateEnvelope({ ...e, schemaVersion: 2 })).toThrow();
    expect(() => validateEnvelope({ ...e, chamadoId: "id" })).toThrow();
  });
});
