import React, { useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  LayoutDashboard,
  ListTodo,
  Columns3,
  Bell,
  Plus,
  Search,
  ArrowLeft,
  RefreshCw,
} from "lucide-react";
import "./style.css";
import { api } from "./api";
import {
  Chamado,
  Historico,
  Notificacao,
  Page,
  Summary,
  status,
  labels,
  next,
} from "./types";
import { Empty, TicketList } from "./components";
function App() {
  const [view, setView] = useState("dashboard");
  const [summary, setSummary] = useState<Summary | null>(null);
  const [boardItems, setBoardItems] = useState<Chamado[]>([]);
  const [page, setPage] = useState<Page<Chamado> | null>(null);
  const [recent, setRecent] = useState<Chamado[]>([]);
  const [notificationPage, setNotificationPage] = useState(1);
  const [notificationError, setNotificationError] = useState("");
  const [reload, setReload] = useState(0);
  const [loading, setLoading] = useState({
    list: true,
    dashboard: true,
    notifications: true,
    detail: false,
  });
  const listSequence = useRef(0);
  const modalRef = useRef<HTMLFormElement>(null);
  const openerRef = useRef<HTMLElement | null>(null);
  const [notifications, setNotifications] = useState<Page<Notificacao> | null>(
    null,
  );
  const [selected, setSelected] = useState<Chamado | null>(null);
  const [history, setHistory] = useState<Historico[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [filterStatus, setFilterStatus] = useState("");
  const [filterPriority, setFilterPriority] = useState("");
  const [number, setNumber] = useState(1);
  const [showCreate, setShowCreate] = useState(false);
  const [draft, setDraft] = useState({
    titulo: "",
    descricao: "",
    solicitante: "",
    categoria: "TI",
    prioridade: "MEDIA",
  });
  const [edit, setEdit] = useState({
    status: "",
    prioridade: "",
    responsavel: "",
  });
  const loadDashboard = async () => {
    setLoading((old) => ({ ...old, dashboard: true }));
    try {
      const [summaryData, recentData] = await Promise.all([
        api<Summary>("/dashboard/resumo"),
        api<Page<Chamado>>("/chamados?pagina=1&limite=5"),
      ]);
      setSummary(summaryData);
      setRecent(recentData.items);
    } catch (e) {
      setError(String(e instanceof Error ? e.message : e));
    } finally {
      setLoading((old) => ({ ...old, dashboard: false }));
    }
  };
  const loadNotifications = async (pageNumber = notificationPage) => {
    setLoading((old) => ({ ...old, notifications: true }));
    try {
      setNotifications(
        await api<Page<Notificacao>>(
          `/notificacoes?pagina=${pageNumber}&limite=20`,
        ),
      );
      setNotificationError("");
    } catch (e) {
      setNotificationError(String(e instanceof Error ? e.message : e));
    } finally {
      setLoading((old) => ({ ...old, notifications: false }));
    }
  };
  const loadDetail = async (id: string) => {
    setLoading((old) => ({ ...old, detail: true }));
    try {
      const [detail, entries] = await Promise.all([
        api<Chamado>("/chamados/" + id),
        api<Historico[]>("/chamados/" + id + "/historico"),
      ]);
      setSelected(detail);
      setHistory(entries);
      setEdit({
        status: detail.status,
        prioridade: detail.prioridade,
        responsavel: detail.responsavel || "",
      });
    } catch (e) {
      setError(String(e instanceof Error ? e.message : e));
    } finally {
      setLoading((old) => ({ ...old, detail: false }));
    }
  };
  const refresh = async () => {
    setError("");
    await Promise.allSettled([
      loadDashboard(),
      loadNotifications(),
      selected ? loadDetail(selected.id) : Promise.resolve(),
    ]);
    setReload((n) => n + 1);
  };
  useEffect(() => {
    const sequence = ++listSequence.current;
    const controller = new AbortController();
    setLoading((old) => ({ ...old, list: true }));
    const params = new URLSearchParams({
      pagina: String(number),
      limite: "20",
      ...(search ? { busca: search } : {}),
      ...(filterStatus ? { status: filterStatus } : {}),
      ...(filterPriority ? { prioridade: filterPriority } : {}),
    });
    api<Page<Chamado>>("/chamados?" + params, { signal: controller.signal })
      .then((result) => {
        if (sequence === listSequence.current) setPage(result);
      })
      .catch((e) => {
        if (!controller.signal.aborted) setError(String(e));
      })
      .finally(() => {
        if (sequence === listSequence.current)
          setLoading((old) => ({ ...old, list: false }));
      });
    return () => controller.abort();
  }, [number, search, filterStatus, filterPriority, reload]);
  useEffect(() => {
    void loadDashboard();
  }, []);
  useEffect(() => {
    void loadNotifications(notificationPage);
  }, [notificationPage]);
  useEffect(() => {
    const timer = setInterval(() => {
      if (!document.hidden) void loadNotifications(notificationPage);
    }, 10000);
    return () => clearInterval(timer);
  }, [notificationPage]);
  useEffect(() => {
    if (!showCreate) return;
    const previous = openerRef.current;
    modalRef.current?.querySelector<HTMLInputElement>("input")?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setShowCreate(false);
        return;
      }
      if (event.key !== "Tab") return;
      const focusables = Array.from(
        modalRef.current?.querySelectorAll<HTMLElement>(
          "button, input, textarea, select",
        ) || [],
      );
      if (!focusables.length) return;
      const first = focusables[0],
        last = focusables[focusables.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      previous?.focus();
    };
  }, [showCreate]);
  useEffect(() => {
    if (view !== "kanban") return;
    let active = true;
    const load = async () => {
      setBusy(true);
      setError("");
      try {
        let all: Chamado[] = [];
        let p = 1;
        while (true) {
          const data = await api<Page<Chamado>>(
            "/chamados?" +
              new URLSearchParams({ pagina: String(p), limite: "100" }),
          );
          all = all.concat(data.items);
          if (all.length >= data.total) break;
          p++;
        }
        if (active) setBoardItems(all);
      } catch (e) {
        if (active) setError(String(e));
      } finally {
        if (active) setBusy(false);
      }
    };
    void load();
    return () => {
      active = false;
    };
  }, [view, summary]);
  const open = async (c: Chamado) => {
    setSelected(c);
    setView("detail");
    setError("");
    await loadDetail(c.id);
  };
  const create = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      await api("/chamados", { method: "POST", body: JSON.stringify(draft) });
      setShowCreate(false);
      setDraft({
        titulo: "",
        descricao: "",
        solicitante: "",
        categoria: "TI",
        prioridade: "MEDIA",
      });
      setView("list");
      setNumber(1);
      await refresh();
    } catch (e) {
      setError(String(e instanceof Error ? e.message : e));
    } finally {
      setBusy(false);
    }
  };
  const save = async () => {
    if (!selected || busy) return;
    if (
      edit.status === "CANCELADO" &&
      selected.status !== "CANCELADO" &&
      !window.confirm("Cancelar este chamado? O cancelamento é definitivo.")
    )
      return;
    setBusy(true);
    setError("");
    try {
      await api("/chamados/" + selected.id, {
        method: "PATCH",
        body: JSON.stringify({
          status: edit.status,
          prioridade: edit.prioridade,
          responsavel: edit.responsavel.trim() || null,
        }),
      });
      await refresh();
    } catch (e) {
      setError(String(e instanceof Error ? e.message : e));
    } finally {
      setBusy(false);
    }
  };
  const changeBoardStatus = async (id: string, nextStatus: string) => {
    if (busy) return;
    if (
      nextStatus === "CANCELADO" &&
      !window.confirm("Cancelar este chamado? O cancelamento é definitivo.")
    )
      return;
    setBusy(true);
    setError("");
    try {
      await api("/chamados/" + id, {
        method: "PATCH",
        body: JSON.stringify({ status: nextStatus }),
      });
      await refresh();
    } catch (e) {
      setError(String(e instanceof Error ? e.message : e));
    } finally {
      setBusy(false);
    }
  };
  const nav = [
    ["dashboard", "Visão geral", LayoutDashboard],
    ["list", "Chamados", ListTodo],
    ["kanban", "Quadro", Columns3],
    ["notifications", "Notificações", Bell],
  ] as const;
  return (
    <div className="app">
      <aside className="sidebar">
        <div className="brand">
          <span className="brand-mark">R</span>
          <span>
            Resolve<span className="brand-light">Desk</span>
            <small>Central de atendimento</small>
          </span>
        </div>
        <nav aria-label="Navegação principal">
          {nav.map(([key, label, Icon]) => (
            <button
              key={key}
              className={"nav-link " + (view === key ? "active" : "")}
              onClick={() => {
                setView(key);
                setSelected(null);
                setError("");
              }}
            >
              <Icon size={19} />
              <span>{label}</span>
              {key === "notifications" && !!notifications?.total && (
                <b>{notifications.total}</b>
              )}
            </button>
          ))}
        </nav>
        <div className="sidebar-foot">
          Ambiente de demonstração
          <br />
          <strong>Dados fictícios</strong>
        </div>
      </aside>
      <div className="workspace">
        <header className="topbar">
          <span>Atendimento interno</span>
          <button
            className="icon-button"
            onClick={() => void refresh()}
            aria-label="Atualizar dados"
            disabled={busy}
          >
            <RefreshCw size={18} />
          </button>
        </header>
        <main>
          <div className="heading">
            <div>
              <div className="eyebrow">CENTRAL DE CHAMADOS</div>
              <h1>
                {view === "dashboard"
                  ? "Visão geral"
                  : view === "list"
                    ? "Chamados"
                    : view === "kanban"
                      ? "Quadro de atendimento"
                      : view === "notifications"
                        ? "Notificações"
                        : "Detalhes do chamado"}
              </h1>
              <p>
                {view === "dashboard"
                  ? "Acompanhe a situação atual do atendimento."
                  : view === "list"
                    ? "Encontre e acompanhe solicitações em um só lugar."
                    : view === "kanban"
                      ? "Movimente chamados pelas etapas do atendimento."
                      : view === "notifications"
                        ? "Atualizações recentes da central."
                        : "Consulte informações e registre atualizações."}
              </p>
            </div>
            <button
              className="primary"
              onClick={(e) => {
                openerRef.current = e.currentTarget;
                setShowCreate(true);
              }}
            >
              <Plus size={18} /> Novo chamado
            </button>
          </div>
          {error && (
            <div role="alert" className="alert">
              {error}{" "}
              <button onClick={() => void refresh()}>Tentar novamente</button>
            </div>
          )}
          {busy && (
            <div className="loading" role="status">
              Atualizando dados...
            </div>
          )}
          {view === "dashboard" && (
            <>
              <div className="summary">
                <div className="total-card">
                  <span>Total de chamados</span>
                  <strong>{summary?.total ?? "..."}</strong>
                  <small>Solicitações registradas</small>
                </div>
                {status.map((s) => (
                  <div className="stat-card" key={s}>
                    <span className={"dot " + s}></span>
                    <span>{labels[s]}</span>
                    <strong>{summary?.porStatus[s] ?? "..."}</strong>
                  </div>
                ))}
              </div>
              <section className="panel">
                <div className="panel-head">
                  <div>
                    <h2>Chamados recentes</h2>
                    <p>Últimas solicitações registradas</p>
                  </div>
                  <button
                    className="text-button"
                    onClick={() => setView("list")}
                  >
                    Ver todos
                  </button>
                </div>
                {loading.dashboard ? (
                  <p role="status" className="muted">
                    Carregando chamados recentes...
                  </p>
                ) : (
                  <TicketList items={recent} open={open} />
                )}
              </section>
            </>
          )}
          {view === "list" && (
            <>
              <div className="filters">
                <label className="search">
                  <Search size={18} />
                  <input
                    aria-label="Buscar por título"
                    placeholder="Buscar por título"
                    value={search}
                    onChange={(e) => {
                      setSearch(e.target.value);
                      setNumber(1);
                    }}
                  />
                </label>
                <select
                  aria-label="Filtrar por status"
                  value={filterStatus}
                  onChange={(e) => {
                    setFilterStatus(e.target.value);
                    setNumber(1);
                  }}
                >
                  <option value="">Todos os status</option>
                  {status.map((s) => (
                    <option key={s} value={s}>
                      {labels[s]}
                    </option>
                  ))}
                </select>
                <select
                  aria-label="Filtrar por prioridade"
                  value={filterPriority}
                  onChange={(e) => {
                    setFilterPriority(e.target.value);
                    setNumber(1);
                  }}
                >
                  <option value="">Todas as prioridades</option>
                  {["BAIXA", "MEDIA", "ALTA"].map((s) => (
                    <option key={s} value={s}>
                      {labels[s]}
                    </option>
                  ))}
                </select>
              </div>
              <section className="panel">
                {loading.list ? (
                  <p role="status" className="muted">
                    Carregando chamados...
                  </p>
                ) : (
                  <TicketList items={page?.items || []} open={open} />
                )}
              </section>
              <div className="pagination">
                <span>{page?.total || 0} chamado(s)</span>
                <div>
                  <button
                    disabled={number <= 1}
                    onClick={() => setNumber(number - 1)}
                  >
                    Anterior
                  </button>
                  <span>Página {number}</span>
                  <button
                    disabled={!page || number * 20 >= page.total}
                    onClick={() => setNumber(number + 1)}
                  >
                    Próxima
                  </button>
                </div>
              </div>
            </>
          )}
          {view === "kanban" && (
            <div className="board">
              {status.map((s) => (
                <section className="board-col" key={s}>
                  <h2>
                    <span className={"dot " + s}></span>
                    {labels[s]}{" "}
                    <small>
                      {boardItems.filter((c) => c.status === s).length ?? 0}
                    </small>
                  </h2>
                  {boardItems
                    .filter((c) => c.status === s)
                    .map((c) => (
                      <div className="board-ticket" key={c.id}>
                        <button
                          className="board-open"
                          onClick={() => void open(c)}
                        >
                          <strong>{c.titulo}</strong>
                          <span>{c.solicitante}</span>
                          <small>
                            {labels[c.prioridade]} ·{" "}
                            {new Date(c.createdAt).toLocaleDateString("pt-BR")}
                          </small>
                        </button>
                        {next[c.status].length > 0 && (
                          <select
                            aria-label={`Mudar status de ${c.titulo}`}
                            defaultValue=""
                            disabled={busy}
                            onChange={(e) => {
                              if (e.target.value)
                                void changeBoardStatus(c.id, e.target.value);
                            }}
                          >
                            <option value="">Mudar status</option>
                            {next[c.status].map((option) => (
                              <option key={option} value={option}>
                                {labels[option]}
                              </option>
                            ))}
                          </select>
                        )}
                      </div>
                    ))}
                  {!boardItems.some((c) => c.status === s) && (
                    <p className="empty-col">Nenhum chamado nesta etapa.</p>
                  )}
                </section>
              ))}
            </div>
          )}
          {view === "notifications" && (
            <section className="panel">
              <div className="panel-head">
                <div>
                  <h2>Atividade recente</h2>
                  <p>Atualizada automaticamente a cada 10 segundos</p>
                </div>
              </div>
              {notificationError && (
                <div role="alert" className="alert">
                  Falha ao carregar notificações: {notificationError}{" "}
                  <button onClick={() => void loadNotifications()}>
                    Tentar novamente
                  </button>
                </div>
              )}
              {loading.notifications && !notifications ? (
                <p role="status" className="muted">
                  Carregando notificações...
                </p>
              ) : notificationError && !notifications ? null : notifications
                  ?.items.length ? (
                notifications.items.map((n) => (
                  <button
                    className="notification"
                    key={n.id}
                    onClick={() => {
                      const c = page?.items.find((x) => x.id === n.chamadoId);
                      if (c) void open(c);
                      else
                        void api<Chamado>("/chamados/" + n.chamadoId)
                          .then(open)
                          .catch((e) => setError(String(e)));
                    }}
                  >
                    <span className="notice-icon">
                      <Bell size={18} />
                    </span>
                    <span>
                      <strong>{n.mensagem}</strong>
                      <small>
                        {new Date(n.createdAt).toLocaleString("pt-BR")}
                      </small>
                    </span>
                  </button>
                ))
              ) : (
                <Empty
                  onCreate={() => setShowCreate(true)}
                  text="Nenhuma notificação ainda."
                />
              )}
              <div className="pagination">
                <span>{notifications?.total ?? 0} notificação(ões)</span>
                <div>
                  <button
                    disabled={notificationPage <= 1}
                    onClick={() => setNotificationPage((n) => n - 1)}
                  >
                    Anterior
                  </button>
                  <span>Página {notificationPage}</span>
                  <button
                    disabled={
                      !notifications ||
                      notificationPage * 20 >= notifications.total
                    }
                    onClick={() => setNotificationPage((n) => n + 1)}
                  >
                    Próxima
                  </button>
                </div>
              </div>
            </section>
          )}
          {view === "detail" && selected && (
            <>
              <button
                className="back"
                onClick={() => {
                  setView("list");
                  setSelected(null);
                }}
              >
                <ArrowLeft size={18} /> Voltar aos chamados
              </button>
              <div className="detail-grid">
                <section className="panel detail-main">
                  <div className="detail-title">
                    <span className={"badge " + selected.status}>
                      {labels[selected.status]}
                    </span>
                    <h2>{selected.titulo}</h2>
                    <p>
                      Criado em{" "}
                      {new Date(selected.createdAt).toLocaleString("pt-BR")}
                    </p>
                  </div>
                  <h3>Descrição</h3>
                  <p className="description">{selected.descricao}</p>
                  <div className="meta">
                    <div>
                      <small>Solicitante</small>
                      <strong>{selected.solicitante}</strong>
                    </div>
                    <div>
                      <small>Categoria</small>
                      <strong>{labels[selected.categoria]}</strong>
                    </div>
                  </div>
                  <h3>Histórico</h3>
                  {loading.detail ? (
                    <p role="status" className="muted">
                      Carregando histórico...
                    </p>
                  ) : history.length ? (
                    history.map((h) => (
                      <div className="history" key={h.id}>
                        <span className="history-dot" />
                        <div>
                          <strong>
                            {h.campo === "status"
                              ? "Status"
                              : h.campo === "prioridade"
                                ? "Prioridade"
                                : "Responsável"}{" "}
                            alterado
                          </strong>
                          <p>
                            {h.valorAnterior
                              ? labels[h.valorAnterior] || h.valorAnterior
                              : "Não definido"}{" "}
                            →{" "}
                            {h.valorNovo
                              ? labels[h.valorNovo] || h.valorNovo
                              : "Não definido"}
                          </p>
                          <small>
                            {new Date(h.createdAt).toLocaleString("pt-BR")}
                          </small>
                        </div>
                      </div>
                    ))
                  ) : (
                    <p className="muted">Nenhuma alteração registrada.</p>
                  )}
                </section>
                <section className="panel detail-side">
                  <h2>Atualizar chamado</h2>
                  <label>
                    Status
                    <select
                      value={edit.status}
                      onChange={(e) =>
                        setEdit({ ...edit, status: e.target.value })
                      }
                    >
                      <option value={selected.status}>
                        {labels[selected.status]}
                      </option>
                      {next[selected.status].map((s) => (
                        <option key={s} value={s}>
                          {labels[s]}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label>
                    Prioridade
                    <select
                      value={edit.prioridade}
                      onChange={(e) =>
                        setEdit({ ...edit, prioridade: e.target.value })
                      }
                    >
                      {["BAIXA", "MEDIA", "ALTA"].map((s) => (
                        <option key={s} value={s}>
                          {labels[s]}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label>
                    Responsável
                    <input
                      value={edit.responsavel}
                      maxLength={120}
                      placeholder="Não atribuído"
                      onChange={(e) =>
                        setEdit({ ...edit, responsavel: e.target.value })
                      }
                    />
                  </label>
                  <button
                    className="primary full"
                    onClick={() => void save()}
                    disabled={busy}
                  >
                    Salvar alterações
                  </button>
                </section>
              </div>
            </>
          )}
        </main>
      </div>
      {showCreate && (
        <div
          className="modal-backdrop"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setShowCreate(false);
          }}
        >
          <form
            className="modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="create-title"
            ref={modalRef}
            onSubmit={create}
          >
            <div className="modal-head">
              <div>
                <span className="eyebrow">NOVA SOLICITAÇÃO</span>
                <h2 id="create-title">Criar chamado</h2>
              </div>
              <button
                type="button"
                className="close"
                aria-label="Fechar"
                onClick={() => setShowCreate(false)}
              >
                ×
              </button>
            </div>
            {error && (
              <div role="alert" className="alert">
                {error}
              </div>
            )}
            <label>
              Título
              <input
                required
                maxLength={120}
                value={draft.titulo}
                onChange={(e) => setDraft({ ...draft, titulo: e.target.value })}
                placeholder="Resumo do problema"
              />
            </label>
            <label>
              Descrição
              <textarea
                required
                maxLength={2000}
                rows={4}
                value={draft.descricao}
                onChange={(e) =>
                  setDraft({ ...draft, descricao: e.target.value })
                }
                placeholder="Descreva o que aconteceu"
              />
            </label>
            <label>
              Solicitante
              <input
                required
                maxLength={120}
                value={draft.solicitante}
                onChange={(e) =>
                  setDraft({ ...draft, solicitante: e.target.value })
                }
                placeholder="Nome do solicitante"
              />
            </label>
            <div className="form-row">
              <label>
                Categoria
                <select
                  value={draft.categoria}
                  onChange={(e) =>
                    setDraft({ ...draft, categoria: e.target.value })
                  }
                >
                  {["TI", "INFRAESTRUTURA", "ADMINISTRATIVO", "OUTROS"].map(
                    (s) => (
                      <option key={s} value={s}>
                        {labels[s]}
                      </option>
                    ),
                  )}
                </select>
              </label>
              <label>
                Prioridade
                <select
                  value={draft.prioridade}
                  onChange={(e) =>
                    setDraft({ ...draft, prioridade: e.target.value })
                  }
                >
                  {["BAIXA", "MEDIA", "ALTA"].map((s) => (
                    <option key={s} value={s}>
                      {labels[s]}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            <div className="modal-actions">
              <button
                type="button"
                className="secondary"
                onClick={() => setShowCreate(false)}
              >
                Cancelar
              </button>
              <button className="primary" type="submit" disabled={busy}>
                {busy ? "Salvando..." : "Criar chamado"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
