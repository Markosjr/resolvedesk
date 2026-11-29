export async function api<T>(path: string, options?: RequestInit): Promise<T> {
  const r = await fetch("/api/v1" + path, {
    ...options,
    headers: { "Content-Type": "application/json", ...options?.headers },
  });
  if (!r.ok) {
    let message = "Não foi possível concluir a operação. Tente novamente.";
    try {
      const body = await r.json();
      message = Array.isArray(body.message)
        ? body.message.join(", ")
        : body.message || message;
    } catch {
      /* resposta indisponível */
    }
    throw new Error(message);
  }
  return r.json();
}
