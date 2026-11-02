import { expect, test } from "@playwright/test";

test("un asalariado de Granollers sigue su itinerario y conserva el avance", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("link", { name: /He tenido un bebé/ }).click();
  await expect(page.getByRole("status")).toContainText("Vista previa");

  const baja = page.locator('[data-paso="solicitar-baja"]');
  await expect(baja).toHaveAttribute("data-estado", "falta_informacion");

  const municipio = page.getByLabel("¿En qué municipio vives?");
  await municipio.fill("granollers");
  await page.getByRole("button", { name: "Granollers (Barcelona)" }).click();
  await expect(page.getByTestId("municipio-elegido")).toHaveText(
    "Granollers (Barcelona)",
  );
  await page.getByText("Trabajo para una empresa").click();
  await page
    .getByRole("group", { name: /hospital/ })
    .getByText("No", { exact: true })
    .click();
  await page.getByText("No, solo con uno").click();

  const registro = page.locator('[data-paso="inscripcion-registro"]');
  await expect(registro).toContainText("C. de Josep Umbert, 124");
  await expect(baja).toContainText("Certificado de empresa");
  await expect(baja).toHaveAttribute("data-estado", "bloqueado");
  await expect(page.locator('[data-paso="empadronamiento"]')).toContainText(
    "Autorización firmada",
  );
  await expect(page.locator('[data-paso="inscripcion-hospital"]')).toHaveCount(
    0,
  );

  await registro.getByRole("checkbox").check();
  await expect(baja).toHaveAttribute("data-estado", "disponible");
  await expect(page.getByTestId("avance")).toHaveText("1 de 7 hechos");

  await page.reload();
  await expect(page.getByTestId("avance")).toHaveText("1 de 7 hechos");

  await page.getByText("Soy autónomo/a").click();
  await expect(baja).not.toContainText("Certificado de empresa");
  await expect(
    page.locator('[data-paso="avisar-empresa-intervalo"]'),
  ).toHaveCount(0);

  await page.getByRole("button", { name: /Borrar mis respuestas/ }).click();
  await expect(page.getByTestId("avance")).toHaveText("0 de 8 hechos");
});

test("otro municipio se busca sin acentos y no recibe datos de Granollers", async ({
  page,
}) => {
  await page.goto("/nacimiento");
  const municipio = page.getByLabel("¿En qué municipio vives?");
  await municipio.fill("zzzz");
  await expect(page.getByText("No encontramos ese municipio")).toBeVisible();
  await municipio.fill("lhospitalet");
  await page
    .getByRole("button", { name: "L'Hospitalet de Llobregat (Barcelona)" })
    .click();

  await expect(page.getByText("Aún no tenemos las oficinas")).toBeVisible();
  await expect(page.locator('[data-paso="empadronamiento"]')).toContainText(
    "Tu ayuntamiento",
  );
  await expect(page.locator('[data-paso="tarjeta-sanitaria"]')).toContainText(
    "CatSalut",
  );
  await expect(page.locator("body")).not.toContainText("Josep Umbert");
});

test("calcula el último día para avisar a la empresa", async ({ page }) => {
  await page.goto("/nacimiento");
  await page.getByText("Trabajo para una empresa").click();
  await page.getByLabel(/cuándo empieza/).fill("2099-03-20");
  await expect(
    page.locator('[data-paso="avisar-empresa-intervalo"]'),
  ).toContainText("Tienes hasta el 5 de marzo de 2099");
});
