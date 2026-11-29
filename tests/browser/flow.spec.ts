import { test, expect } from "@playwright/test";

test("fluxo de chamado e navegação", async ({ page }) => {
  const title = `Teste UI ${Date.now()} ${Math.random().toString(36).slice(2, 7)}`;
  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: "Visão geral" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Novo chamado" }).click();
  const dialog = page.getByRole("dialog", { name: "Criar chamado" });
  await expect(dialog).toBeVisible();
  await expect(dialog.getByLabel("Título")).toBeFocused();
  await dialog.getByLabel("Título").fill(title);
  await dialog
    .getByLabel("Descrição")
    .fill("Solicitação sintética criada pelo teste de navegador.");
  await dialog.getByLabel("Solicitante").fill("Pessoa Teste UI");
  await dialog.getByRole("button", { name: "Criar chamado" }).click();
  await expect(dialog).toBeHidden();
  await expect(
    page.getByRole("heading", { name: "Chamados", exact: true }),
  ).toBeVisible();
  await page.getByLabel("Buscar por título").fill(title);
  await expect(
    page.getByRole("button", { name: new RegExp(title) }),
  ).toBeVisible();
  await page.getByLabel("Filtrar por status").selectOption("CANCELADO");
  await expect(page.getByText("Nenhum chamado encontrado.")).toBeVisible();
  await page.getByLabel("Filtrar por status").selectOption("ABERTO");
  await page.getByRole("button", { name: new RegExp(title) }).click();
  await expect(page.getByRole("heading", { name: title })).toBeVisible();
  await page.getByLabel("Responsável").fill("Técnica Teste");
  await page.getByLabel("Status").selectOption("EM_ANDAMENTO");
  await page.getByRole("button", { name: "Salvar alterações" }).click();
  await expect(page.getByText("Técnica Teste")).toBeVisible();
  await expect(page.getByText("Aberto → Em andamento")).toBeVisible();
  await page.getByRole("button", { name: "Quadro" }).click();
  await expect(page.getByText(title)).toBeVisible();
  await page.getByLabel(`Mudar status de ${title}`).selectOption("RESOLVIDO");
  await expect(page.getByText(title)).toBeVisible();
  await page.getByRole("button", { name: "Notificações" }).click();
  await expect(
    page.getByRole("heading", { name: "Atividade recente" }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", {
      name: new RegExp("Chamado resolvido: " + title),
    }),
  ).toBeVisible();
  await expect(page.getByText(/notificação\(ões\)/)).toBeVisible();
});

test("validação e teclado do modal", async ({ page }) => {
  await page.goto("/");
  const opener = page.getByRole("button", { name: "Novo chamado" });
  await opener.click();
  const dialog = page.getByRole("dialog", { name: "Criar chamado" });
  await expect(dialog).toBeVisible();
  await dialog.getByRole("button", { name: "Criar chamado" }).click();
  await expect(dialog).toBeVisible();
  await dialog.getByLabel("Título").fill("Rascunho preservado");
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(opener).toBeFocused();
  await opener.click();
  await expect(dialog.getByLabel("Título")).toHaveValue("Rascunho preservado");
  await dialog.getByRole("button", { name: "Fechar" }).focus();
  await page.keyboard.press("Tab");
  await expect(dialog.getByLabel("Título")).toBeFocused();
});

test("paginação real de notificações", async ({ page, request }) => {
  const prefix = `Paginação UI ${Date.now()}`;
  for (let i = 0; i < 21; i++) {
    const response = await request.post("/api/v1/chamados", {
      data: {
        titulo: `${prefix} ${i}`,
        descricao: "Teste sintético de paginação",
        solicitante: "Pessoa Teste",
        categoria: "TI",
        prioridade: "BAIXA",
      },
    });
    expect(response.status()).toBe(201);
  }
  await page.goto("/");
  await page.getByRole("button", { name: "Notificações" }).click();
  const nextPage = page.getByRole("button", { name: "Próxima" });
  await expect(nextPage).toBeEnabled();
  await nextPage.click();
  await expect(page.getByText("Página 2")).toBeVisible();
  expect(await page.locator(".notification").count()).toBeGreaterThan(0);
});
