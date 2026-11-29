import { randomUUID } from "crypto";
import { DomainError } from "./domain";

export const eventTypes = [
  "chamado.criado",
  "chamado.atualizado",
  "chamado.resolvido",
] as const;
export type EventType = (typeof eventTypes)[number];
export type Envelope = {
  eventId: string;
  type: EventType;
  schemaVersion: 1;
  occurredAt: string;
  chamadoId: string;
  correlationId: string;
  titulo: string;
};
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const isUuid = (value: string) => uuid.test(value);
export function correlationId(value: unknown): string {
  return typeof value === "string" && /^[\w-]{1,80}$/.test(value)
    ? value
    : randomUUID();
}
export function envelope(
  type: EventType,
  chamadoId: string,
  titulo: string,
  requestId: string,
): Envelope {
  return validateEnvelope({
    eventId: randomUUID(),
    type,
    schemaVersion: 1,
    occurredAt: new Date().toISOString(),
    chamadoId,
    correlationId: requestId,
    titulo,
  });
}
export function validateEnvelope(value: unknown): Envelope {
  if (!value || typeof value !== "object")
    throw new DomainError("Envelope inválido");
  const e = value as Record<string, unknown>;
  if (
    !isUuid(String(e.eventId)) ||
    !eventTypes.includes(e.type as EventType) ||
    e.schemaVersion !== 1 ||
    !isUuid(String(e.chamadoId)) ||
    typeof e.correlationId !== "string" ||
    !/^[\w-]{1,80}$/.test(e.correlationId) ||
    typeof e.titulo !== "string" ||
    !e.titulo.trim() ||
    e.titulo.length > 120 ||
    typeof e.occurredAt !== "string" ||
    !Number.isFinite(Date.parse(e.occurredAt))
  ) {
    throw new DomainError("Envelope inválido");
  }
  return e as Envelope;
}
export class Notificacao {
  readonly mensagem: string;
  readonly event: Envelope;
  constructor(event: Envelope) {
    this.event = validateEnvelope(event);
    const prefix =
      event.type === "chamado.criado"
        ? "Novo chamado"
        : event.type === "chamado.resolvido"
          ? "Chamado resolvido"
          : "Chamado atualizado";
    this.mensagem = `${prefix}: ${event.titulo}`;
    if (this.mensagem.length > 250)
      throw new DomainError("Mensagem excede 250 caracteres");
  }
}
