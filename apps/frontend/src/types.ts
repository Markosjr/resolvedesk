export type Chamado = {
  id: string;
  titulo: string;
  descricao: string;
  solicitante: string;
  categoria: string;
  prioridade: string;
  status: string;
  responsavel: string | null;
  createdAt: string;
};
export type Historico = {
  id: string;
  campo: string;
  valorAnterior: string | null;
  valorNovo: string | null;
  createdAt: string;
};
export type Notificacao = {
  id: string;
  mensagem: string;
  createdAt: string;
  chamadoId: string;
};
export type Page<T> = {
  items: T[];
  total: number;
  pagina: number;
  limite: number;
};
export type Summary = { total: number; porStatus: Record<string, number> };
export const status = ["ABERTO", "EM_ANDAMENTO", "RESOLVIDO", "CANCELADO"];
export const labels: Record<string, string> = {
  ABERTO: "Aberto",
  EM_ANDAMENTO: "Em andamento",
  RESOLVIDO: "Resolvido",
  CANCELADO: "Cancelado",
  BAIXA: "Baixa",
  MEDIA: "Média",
  ALTA: "Alta",
  TI: "TI",
  INFRAESTRUTURA: "Infraestrutura",
  ADMINISTRATIVO: "Administrativo",
  OUTROS: "Outros",
};
export const next: Record<string, string[]> = {
  ABERTO: ["EM_ANDAMENTO", "CANCELADO"],
  EM_ANDAMENTO: ["RESOLVIDO", "CANCELADO"],
  RESOLVIDO: ["ABERTO"],
  CANCELADO: [],
};
