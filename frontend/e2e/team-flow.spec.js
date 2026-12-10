import { expect, test } from "@playwright/test";

// Критический сценарий: регистрация -> создание команды -> заявка другого студента -> принятие заявки.

const uid = () => `${Date.now()}${Math.floor(Math.random() * 1000)}`;

test("студент регистрируется, создаёт команду и принимает заявку", async ({ page, browser }) => {
  const id = uid();
  const username = `e2e_${id}`;
  const teamName = `E2E Team ${id}`;

  // 1. Регистрация
  await page.goto("/register");
  await page.getByLabel("Имя").fill("Тест");
  await page.getByLabel("Фамилия").fill("Студент");
  await page.getByLabel("Логин").fill(username);
  await page.getByLabel("Email").fill(`${username}@teamfinder.test`);
  await page.getByLabel("Пароль", { exact: true }).fill("Str0ngPass!42");
  await page.getByLabel("Повторите пароль").fill("Str0ngPass!42");
  await page.getByLabel("Университет").selectOption({ index: 1 });
  await page.getByRole("button", { name: "Зарегистрироваться" }).click();
  await expect(page.getByRole("heading", { name: /Привет/ })).toBeVisible();

  // 2. Создание команды
  await page.goto("/teams/new");
  await page.getByLabel("Название команды").fill(teamName);
  await page.getByLabel("Тема проекта").fill("Платформа для E2E-тестов");
  await page.getByRole("button", { name: "Сохранить" }).click();
  await expect(page.getByRole("heading", { name: teamName })).toBeVisible();

  // 3. Другой студент (из seed_demo) находит команду и подаёт заявку
  const other = await browser.newContext();
  const otherPage = await other.newPage();
  await otherPage.goto("/login");
  await otherPage.getByLabel("Логин").fill("dias");
  await otherPage.getByLabel("Пароль").fill("demo12345");
  await otherPage.getByRole("button", { name: "Войти" }).click();
  await expect(otherPage.getByRole("heading", { name: /Привет/ })).toBeVisible();
  await otherPage.goto("/teams");
  await otherPage.getByLabel("Поиск по названию, теме, описанию").fill(teamName);
  await otherPage.getByRole("button", { name: "Найти" }).click();
  await otherPage.getByRole("link", { name: teamName }).click();
  otherPage.once("dialog", (d) => d.accept());
  await otherPage.getByRole("button", { name: "Подать заявку" }).click();
  await expect(otherPage.getByText("Заявка отправлена")).toBeVisible();
  await other.close();

  // 4. Создатель принимает заявку во «Входящих»
  await page.goto("/inbox");
  const block = page.locator("section", { has: page.getByRole("heading", { name: "Заявки на вступление в мои команды" }) });
  await block.getByRole("button", { name: "Принять" }).click();
  await expect(block.getByText("Принята")).toBeVisible();

  // 5. Новый участник виден на странице команды
  await page.goto("/teams");
  await page.getByLabel("Поиск по названию, теме, описанию").fill(teamName);
  await page.getByRole("button", { name: "Найти" }).click();
  await page.getByRole("link", { name: teamName }).click();
  await expect(page.getByRole("heading", { name: teamName, level: 1 })).toBeVisible();
  await expect(page.getByText("Участников: 2 из 5 · набор открыт")).toBeVisible();
  await expect(page.getByRole("listitem").filter({ hasText: "Диас" })).toBeVisible();
});

test("неавторизованного пользователя перенаправляет на вход", async ({ page }) => {
  await page.goto("/teams");
  await expect(page).toHaveURL(/\/login/);
  await expect(page.getByRole("heading", { name: "Вход" })).toBeVisible();
});

test("ошибка входа показывает понятное сообщение", async ({ page }) => {
  await page.goto("/login");
  await page.getByLabel("Логин").fill("nobody");
  await page.getByLabel("Пароль").fill("wrong-password");
  await page.getByRole("button", { name: "Войти" }).click();
  await expect(page.getByRole("alert")).toContainText("Неверный логин или пароль");
});
