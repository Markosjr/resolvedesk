import { ListTodo } from "lucide-react";
import { Chamado, labels } from "./types";
export function Empty({
  onCreate,
  text,
}: {
  onCreate: () => void;
  text: string;
}) {
  return (
    <div className="empty">
      <ListTodo size={32} />
      <strong>{text}</strong>
      <p>Crie um chamado para começar a acompanhar o atendimento.</p>
      <button className="secondary" onClick={onCreate}>
        Criar chamado
      </button>
    </div>
  );
}
export function TicketList({
  items,
  open,
}: {
  items: Chamado[];
  open: (c: Chamado) => void;
}) {
  return items.length ? (
    <div className="tickets">
      {items.map((c) => (
        <button key={c.id} className="ticket" onClick={() => void open(c)}>
          <span className="ticket-main">
            <strong>{c.titulo}</strong>
            <small>
              {c.solicitante} · {labels[c.categoria]} ·{" "}
              {new Date(c.createdAt).toLocaleDateString("pt-BR")}
            </small>
          </span>
          <span className={"badge " + c.status}>{labels[c.status]}</span>
          <span className={"priority " + c.prioridade}>
            {labels[c.prioridade]}
          </span>
        </button>
      ))}
    </div>
  ) : (
    <Empty
      onCreate={() =>
        document.querySelector<HTMLButtonElement>(".heading .primary")?.click()
      }
      text="Nenhum chamado encontrado."
    />
  );
}
