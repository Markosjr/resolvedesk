import { ConflictException } from '@nestjs/common';
export const statuses = ['ABERTO','EM_ANDAMENTO','RESOLVIDO','CANCELADO'] as const;
export const prioridades = ['BAIXA','MEDIA','ALTA'] as const;
export const categorias = ['TI','INFRAESTRUTURA','ADMINISTRATIVO','OUTROS'] as const;
export type Status = typeof statuses[number];
export class StatusVO {
  static transicao(atual: Status, novo: Status): boolean {
    if (atual === novo) return false;
    const permitidas: Record<Status, Status[]> = {ABERTO:['EM_ANDAMENTO','CANCELADO'],EM_ANDAMENTO:['RESOLVIDO','CANCELADO'],RESOLVIDO:['ABERTO'],CANCELADO:[]};
    if (!permitidas[atual].includes(novo)) throw new ConflictException('Transição de status não permitida');
    return true;
  }
}
export class PrioridadeVO {
  static validar(valor: string): typeof prioridades[number] {
    if (!prioridades.includes(valor as typeof prioridades[number])) throw new ConflictException('Prioridade inválida');
    return valor as typeof prioridades[number];
  }
}
