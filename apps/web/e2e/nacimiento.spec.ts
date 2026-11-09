import { expect, test, type Page } from "@playwright/test";

async function elegirMunicipio(page: Page, texto: string, nombre: string) {
  await page.getByLabel("¿En qué municipio vives?").fill(texto);
  await page.getByRole("button", { name: nombre }).click();
}

const opcion = (page: Page, nombre: string) =>
  page.getByRole("button", { name: nombre, exact: true });

const pasoEnLista = (page: Page, nombre: RegExp) =>
  page.getByTestId("resultado").getByRole("button", { name: nombre });

test("de contar lo que ha pasado al itinerario de un asalariado de Granollers", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByLabel("¿Qué te ha pasado?").fill("acabo de ser padre");
  await page.getByRole("button", { name: "Continuar" }).click();
  await expect(page.getByText("He tenido un bebé")).toBeVisible();
  await page.getByRole("link", { name: "Sí, es esto" }).click();

  await expect(page.getByRole("status")).toContainText("Vista previa");
  await expect(page.getByTestId("resultado")).toHaveCount(0);

  await elegirMunicipio(page, "granollers", "Granollers (Barcelona)");
  await opcion(page, "Trabajo para una empresa").click();
  await opcion(page, "No").click();
  await opcion(page, "No, solo con uno").click();

  await expect(page.getByTestId("avance")).toHaveText("0 de 7 hechos");
  const paso = page.locator("[data-paso]");
  await expect(paso).toHaveAttribute("data-paso", "inscripcion-registro");
  await expect(paso).toContainText("C. de Josep Umbert, 124");

  await page.getByRole("checkbox").click();
  await expect(page.getByTestId("avance")).toHaveText("1 de 7 hechos");
  await expect(paso).toHaveAttribute("data-paso", "empadronamiento");
  await expect(paso).toContainText("Autorización firmada");

  await page.reload();
  await expect(page.getByTestId("avance")).toHaveText("1 de 7 hechos");

  await pasoEnLista(page, /Pedir la baja/).click();
  await expect(paso).toContainText("Certificado de empresa");

  await page.getByRole("button", { name: /Borrar mis datos/ }).click();
  await expect(page.getByLabel("¿En qué municipio vives?")).toBeVisible();
});

test("otro municipio se encuentra sin apóstrofo, no recibe datos de Granollers y usa toda la pantalla", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/nacimiento");
  await page.getByLabel("¿En qué municipio vives?").fill("zzzz");
  await expect(page.getByText("No encontramos ese municipio")).toBeVisible();
  await elegirMunicipio(
    page,
    "lhospitalet",
    "L'Hospitalet de Llobregat (Barcelona)",
  );
  await opcion(page, "Soy autónomo/a").click();
  await opcion(page, "No").click();

  // El resultado llega sin preguntar por requisitos propios de Granollers.
  const resultado = page.getByTestId("resultado");
  await expect(resultado).toBeVisible();
  const caja = await resultado.boundingBox();
  expect(caja?.width).toBe(1440);
  const detalle = await page.getByRole("main").boundingBox();
  expect(detalle?.width).toBeGreaterThan(1000);

  await expect(page.getByText("Aún no tenemos las oficinas")).toBeVisible();
  await pasoEnLista(page, /Empadronar/).click();
  const paso = page.locator("[data-paso]");
  await expect(paso).toContainText("Tu ayuntamiento");
  await expect(paso).toContainText("Documentos habituales");
  await expect(paso).not.toContainText("Autorización firmada");
  await expect(page.locator("body")).not.toContainText("Josep Umbert");

  await pasoEnLista(page, /Pedir la tarjeta/).click();
  await expect(paso).toContainText("CatSalut");
});

test("se pueden saltar preguntas y volver atrás sin que se suponga nada", async ({
  page,
}) => {
  await page.goto("/nacimiento");
  const saltar = page.getByRole("button", { name: "Saltar esta pregunta" });
  await saltar.click();
  await opcion(page, "Soy autónomo/a").click();
  await page.getByRole("button", { name: "Atrás" }).click();
  await expect(page.getByText("¿Cuál es tu situación laboral?")).toBeVisible();
  await saltar.click();
  await saltar.click();
  await expect(page.getByTestId("avance")).toHaveText("0 de 8 hechos");
  await pasoEnLista(page, /Pedir la baja/).click();
  await expect(page.locator("[data-paso]")).toHaveAttribute(
    "data-estado",
    "falta_informacion",
  );
});

test("calcula el último día para avisar a la empresa", async ({ page }) => {
  await page.goto("/nacimiento");
  await page.getByRole("button", { name: "Saltar esta pregunta" }).click();
  await opcion(page, "Trabajo para una empresa").click();
  await opcion(page, "Sí").click();
  await pasoEnLista(page, /Avisar a tu empresa/).click();
  await page.getByLabel(/cuándo empieza/i).fill("2099-03-20");
  await expect(page.locator("[data-paso]")).toContainText(
    "Tienes hasta el 5 de marzo de 2099",
  );
});

test("no lleva a una guía equivocada", async ({ page }) => {
  await page.goto("/");
  const texto = page.getByLabel("¿Qué te ha pasado?");
  await texto.fill("he perdido el DNI");
  await page.getByRole("button", { name: "Continuar" }).click();
  await expect(
    page.getByText("Todavía no tenemos una guía para esto"),
  ).toBeVisible();

  await page.getByRole("button", { name: "Contar otra cosa" }).click();
  await page.getByLabel("¿Qué te ha pasado?").fill("hemos adoptado a un niño");
  await page.getByRole("button", { name: "Continuar" }).click();
  await expect(page.getByText("Aún no podemos guiarte en esto")).toBeVisible();
});
