import { expect, test, type Page } from "@playwright/test";

async function login(page: Page, role: "admin" | "editor") {
  await page.goto("/admin/login");
  await page.getByLabel("Логин").fill("qa-" + role);
  await page.getByLabel("Пароль").fill("QA-" + role + "-example-2026");
  await page.getByRole("button",{name:"Войти"}).click();
  await expect(page).toHaveURL(/\/admin$/);
}
async function save(page: Page) {
  await page.getByRole("button",{name:"Сохранить",exact:true}).click();
  await expect(page.getByRole("status").filter({hasText:"Изменения сохранены."})).toBeVisible();
}
async function fill(page: Page, name: string, value: string) {
  await page.locator('[name="' + name + '"]').fill(value);
}
async function select(page: Page, name: string, value: string | {label:string}) {
  await page.locator('[name="' + name + '"]').selectOption(value);
}

test("публичные страницы, фильтры, навигация на телефоне", async ({page,request}) => {
  for (const path of ["/","/board","/about","/teams","/teams/akademiya-2015-2024","/coaches","/coaches/aleksandr-sapeta","/matches","/matches/balakovo-2024","/news","/news/kubok-gubernatora-2026","/infrastructure","/equipment","/contacts","/privacy","/robots.txt","/sitemap.xml"]) {
    expect((await request.get(path)).status(),path).toBe(200);
  }
  expect((await request.get("/teams/missing")).status()).toBe(404);
  expect((await request.get("/news/primer-publikatsii")).status()).toBe(404);
  await page.goto("/");
  await expect(page.getByRole("heading",{name:"ФК «Академия»",exact:true})).toBeVisible();
  await expect(page.getByRole("img",{name:"Эмблема ФК «Академия»"})).toBeVisible();
  await expect(page.getByRole("navigation",{name:"Главное меню"}).getByRole("link",{name:"Тренерский штаб"})).toBeVisible();
  await page.goto("/board");
  await page.getByRole("button",{name:"Тренировки",exact:true}).click();
  await expect(page.getByText("Информация обновляется").first()).toBeVisible();
  await page.getByRole("button",{name:"Матчи",exact:true}).click();
  await expect(page.getByRole("link",{name:/Балаково 2016/})).toBeVisible();

  for (const width of [390,768,1024,1440]) {
    await page.setViewportSize({width,height:900});
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  }
  await page.setViewportSize({width:390,height:840});
  await page.locator(".mobile-nav summary").click();
  await page.getByRole("navigation",{name:"Мобильное меню"}).getByRole("link",{name:"Команды",exact:true}).click();
  await expect(page).toHaveURL(/\/teams$/);
  await page.getByLabel("Сезон").selectOption("2026");
  await page.getByRole("button",{name:"Показать"}).click();
  await expect(page.getByRole("heading",{name:"Академия 2014"})).toBeVisible();
  await expect(page.getByRole("heading",{name:"Академия 2015",exact:true})).toHaveCount(0);
});

test("медиатека, черновик, публикация и удаление новости", async ({page,browser,request,baseURL}) => {
  await page.goto("/admin/news");
  await expect(page).toHaveURL(/\/admin\/login$/);
  await page.getByLabel("Логин").fill("qa-admin");
  await page.getByLabel("Пароль").fill("Неверный пароль");
  await page.getByRole("button",{name:"Войти"}).click();
  await expect(page.getByRole("alert").filter({hasText:"Проверьте логин"})).toBeVisible();
  await login(page,"admin");

  await page.goto("/admin/media");
  await fill(page,"name","Фото проверки");
  await fill(page,"alt","Иллюстрация для автоматической проверки");
  await page.locator('input[type="file"]').setInputFiles({name:"bad.webp",mimeType:"image/webp",buffer:Buffer.from("not an image")});
  await page.getByRole("button",{name:"Загрузить"}).click();
  await expect(page.getByRole("alert").filter({hasText:"Файл не удалось прочитать"})).toBeVisible();
  await page.locator('input[type="file"]').setInputFiles("public/team-akademiya.png");
  await page.getByRole("button",{name:"Загрузить"}).click();
  await expect(page.getByRole("heading",{name:"Фото проверки"})).toBeVisible();
  const img = page.getByRole("img",{name:"Иллюстрация для автоматической проверки"});
  const assetPath = (await img.getAttribute("src"))!.split("?")[0];
  expect((await page.request.get(assetPath)).headers()["content-type"]).toBe("image/webp");
  await expect(img).toHaveJSProperty("complete",true);
  expect((await request.get(assetPath)).status()).toBe(404);

  await page.goto("/admin/news/new");
  await fill(page,"title","Проверка редактора новостей");
  await fill(page,"slug","qa-publikatsiya");
  await fill(page,"summary","Автоматический тест новостной формы.");
  await fill(page,"body","## Проверочный заголовок\n\n- Пункт списка\n\n<script>throw 1</script>");
  await select(page,"category","club");
  await select(page,"media_id",{label:"Фото проверки"});
  await save(page);
  expect((await request.get("/news/qa-publikatsiya")).status()).toBe(404);
  await page.getByRole("link",{name:"Предпросмотр"}).click();
  await expect(page.getByRole("heading",{name:"Проверочный заголовок"})).toBeVisible();
  await page.getByRole("link",{name:"К редактированию"}).click();
  await select(page,"status","published");
  await save(page);
  expect((await request.get(assetPath)).status()).toBe(200);

  const publicPage = await browser.newPage({baseURL});
  await publicPage.goto("/news?q=редактора&category=club");
  await publicPage.getByRole("link",{name:/Проверка редактора новостей/}).click();
  await expect(publicPage.getByRole("heading",{name:"Проверочный заголовок"})).toBeVisible();
  await expect(publicPage.getByText("Пункт списка")).toBeVisible();
  await expect(publicPage.locator("article script")).toHaveCount(0);
  await publicPage.close();

  await fill(page,"title","Обновлённая тестовая новость");
  await save(page);
  expect(await (await request.get("/news/qa-publikatsiya")).text()).toContain("Обновлённая тестовая новость");
  await select(page,"status","draft");
  await save(page);
  expect((await request.get("/news/qa-publikatsiya")).status()).toBe(404);
  expect((await request.get(assetPath)).status()).toBe(404);
  await page.locator(".delete-form summary").click();
  await page.getByLabel("Подтверждаю удаление").check();
  await page.getByRole("button",{name:"Удалить запись"}).click();
  await expect(page.getByText("Запись удалена.")).toBeVisible();
  await expect(page.getByRole("link",{name:"Обновлённая тестовая новость"})).toHaveCount(0);
});

test("роли, команды, тренеры и сроки объявлений", async ({page,browser,request,baseURL}) => {
  await login(page,"admin");
  await page.goto("/admin/coaches/new");
  await fill(page,"title","Тестовый тренер");
  await fill(page,"slug","qa-trener");
  await select(page,"status","published");
  await save(page);
  await page.goto("/admin/teams/new");
  await fill(page,"title","Тестовая команда");
  await fill(page,"slug","qa-komanda");
  await fill(page,"age_group","Тестовая категория");
  await fill(page,"season","Тестовый сезон");
  await select(page,"status","published");
  await page.getByLabel("Тестовый тренер",{exact:true}).check();
  await save(page);
  expect(await (await request.get("/teams/qa-komanda")).text()).toContain("Тестовый тренер");
  expect(await (await request.get("/coaches/qa-trener")).text()).toContain("Тестовая команда");

  const editor = await browser.newPage({baseURL});
  await login(editor,"editor");
  await editor.goto("/admin/users");
  await expect(editor).toHaveURL(/notice=denied/);
  await editor.goto("/admin/teams/new");
  await expect(editor).toHaveURL(/notice=denied/);
  await editor.goto("/admin/announcements/new");
  await fill(editor,"title","Тестовое срочное объявление");
  await fill(editor,"slug","qa-stend");
  await fill(editor,"body","Проверка информационного стенда.");
  await select(editor,"category","changes");
  await select(editor,"status","published");
  await editor.getByLabel("Срочное объявление").check();
  await editor.getByLabel("Закрепить").check();
  await save(editor);
  expect(await (await request.get("/board")).text()).toContain("Тестовое срочное объявление");
  await fill(editor,"ends_at","2024-01-01T18:00");
  await save(editor);
  expect(await (await request.get("/board")).text()).not.toContain("Тестовое срочное объявление");
  await editor.getByRole("button",{name:"Выйти"}).click();
  await expect(editor).toHaveURL(/\/admin\/login$/);
  await editor.close();
});

test("обращение сохраняется и доступно администратору", async ({page,browser,baseURL}) => {
  await page.goto("/contacts");
  await page.getByLabel("Ваше имя").fill("Тестовый посетитель");
  await page.getByLabel("Телефон или почта").fill("visitor@example.test");
  await page.getByLabel("Сообщение").fill("Текст для проверки доставки обращения.");
  await page.getByLabel(/Я согласен/).check();
  await page.getByRole("button",{name:"Отправить обращение"}).click();
  await expect(page.getByRole("status")).toContainText("Обращение получено.");
  const admin = await browser.newPage({baseURL});
  await login(admin,"admin");
  await admin.goto("/admin/inquiries");
  await expect(admin.getByRole("heading",{name:"Тестовый посетитель"})).toBeVisible();
  await admin.getByRole("button",{name:"Отметить обработанным"}).click();
  await expect(admin.getByText("Обработано",{exact:true})).toBeVisible();
  await admin.close();
});

test("настройки меняют главную, навигацию и заголовок раздела", async ({page,request}) => {
  await login(page,"admin");
  await page.goto("/admin/settings");
  await page.getByText("Главная страница",{exact:true}).click();
  await fill(page,"home_title","Главная редакции");
  await page.getByText("Названия в меню",{exact:true}).click();
  await fill(page,"nav_coaches","Тренеры академии");
  await page.getByText("Заголовки и описания страниц",{exact:true}).click();
  await fill(page,"page_coaches_title","Тренеры клуба");
  await page.getByRole("button",{name:"Сохранить",exact:true}).click();
  await expect(page.getByText("Настройки сохранены.")).toBeVisible();
  await page.goto("/");
  await expect(page.getByRole("heading",{name:"Главная редакции",exact:true})).toBeVisible();
  await page.getByRole("navigation",{name:"Главное меню"}).getByRole("link",{name:"Тренеры академии",exact:true}).click();
  await expect(page.getByRole("heading",{name:"Тренеры клуба",exact:true})).toBeVisible();
  expect(await (await request.get("/coaches")).text()).toContain("Тренеры клуба");
});
