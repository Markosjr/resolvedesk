export const statuses = [
  "ABERTO",
  "EM_ANDAMENTO",
  "RESOLVIDO",
  "CANCELADO",
] as const;
export const prioridades = ["BAIXA", "MEDIA", "ALTA"] as const;
export const categorias = [
  "TI",
  "INFRAESTRUTURA",
  "ADMINISTRATIVO",
  "OUTROS",
] as const;
export type Status = (typeof statuses)[number];
export type Prioridade = (typeof prioridades)[number];
export type Categoria = (typeof categorias)[number];

export class DomainError extends Error {
  constructor(
    message: string,
    readonly kind: "invalid" | "conflict" = "invalid",
  ) {
    super(message);
  }
}

function text(value: unknown, field: string, limit: number): string {
  if (typeof value !== "string" || !value.trim() || value.length > limit) {
    throw new DomainError(`${field} deve ter entre 1 e ${limit} caracteres`);
  }
  return value.trim();
}

function choice<T extends string>(
  value: unknown,
  options: readonly T[],
  field: string,
): T {
  if (!options.includes(value as T)) throw new DomainError(`${field} inválida`);
  return value as T;
}

export class StatusVO {
  static validar(value: unknown): Status {
    return choice(value, statuses, "Status");
  }
  static transicao(current: Status, next: Status): boolean {
    this.validar(current);
    this.validar(next);
    if (current === next) return false;
    const allowed: Record<Status, readonly Status[]> = {
      ABERTO: ["EM_ANDAMENTO", "CANCELADO"],
      EM_ANDAMENTO: ["RESOLVIDO", "CANCELADO"],
      RESOLVIDO: ["ABERTO"],
      CANCELADO: [],
    };
    if (!allowed[current].includes(next))
      throw new DomainError("Transição de status não permitida", "conflict");
    return true;
  }
}

export class PrioridadeVO {
  static validar(value: unknown): Prioridade {
    return choice(value, prioridades, "Prioridade");
  }
}

export type ChamadoFields = {
  id?: string;
  titulo: string;
  descricao: string;
  solicitante: string;
  categoria: string;
  prioridade: string;
  status?: string;
  responsavel?: string | null;
  version?: number;
};
export type Mudanca = {
  campo: "status" | "prioridade" | "responsavel";
  valorAnterior: string | null;
  valorNovo: string | null;
};

export class HistoricoChamado {
  constructor(
    readonly campo: Mudanca["campo"],
    readonly valorAnterior: string | null,
    readonly valorNovo: string | null,
  ) {
    if (valorAnterior === valorNovo)
      throw new DomainError("Histórico redundante");
  }
}

export class Chamado {
  readonly titulo: string;
  readonly descricao: string;
  readonly solicitante: string;
  readonly categoria: Categoria;
  prioridade: Prioridade;
  status: Status;
  responsavel: string | null;
  readonly version: number;
  readonly id?: string;

  constructor(fields: ChamadoFields) {
    this.id = fields.id;
    this.titulo = text(fields.titulo, "Título", 120);
    this.descricao = text(fields.descricao, "Descrição", 2000);
    this.solicitante = text(fields.solicitante, "Solicitante", 120);
    this.categoria = choice(fields.categoria, categorias, "Categoria");
    this.prioridade = PrioridadeVO.validar(fields.prioridade);
    this.status = StatusVO.validar(fields.status ?? "ABERTO");
    this.responsavel =
      fields.responsavel == null
        ? null
        : text(fields.responsavel, "Responsável", 120);
    this.version = fields.version ?? 0;
    if (!Number.isSafeInteger(this.version) || this.version < 0)
      throw new DomainError("Versão inválida");
  }

  alterar(input: {
    status?: string;
    prioridade?: string;
    responsavel?: string | null;
  }): HistoricoChamado[] {
    if (!Object.keys(input).length)
      throw new DomainError("Informe uma alteração");
    const changes: HistoricoChamado[] = [];
    if (input.status !== undefined) {
      const next = StatusVO.validar(input.status);
      if (StatusVO.transicao(this.status, next))
        changes.push(new HistoricoChamado("status", this.status, next));
    }
    if (input.prioridade !== undefined) {
      const next = PrioridadeVO.validar(input.prioridade);
      if (next !== this.prioridade)
        changes.push(new HistoricoChamado("prioridade", this.prioridade, next));
    }
    if (input.responsavel !== undefined) {
      const next =
        input.responsavel === null
          ? null
          : text(input.responsavel, "Responsável", 120);
      if (next !== this.responsavel)
        changes.push(
          new HistoricoChamado("responsavel", this.responsavel, next),
        );
    }
    for (const change of changes) {
      if (change.campo === "status") this.status = change.valorNovo as Status;
      if (change.campo === "prioridade")
        this.prioridade = change.valorNovo as Prioridade;
      if (change.campo === "responsavel") this.responsavel = change.valorNovo;
    }
    return changes;
  }
}
