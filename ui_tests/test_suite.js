// Pruebas de sistema/UI con Selenium WebDriver + Mocha usando Page Object Model.
// Requisitos: API corriendo con datos demo (npm run seed:demo, o npm run ci:api) y Chrome o Firefox.
const assert = require('node:assert/strict');
const { buildDriver } = require('./support/driverFactory');
const LoginPage = require('./pages/LoginPage');
const CatalogPage = require('./pages/CatalogPage');

const URL = process.env.NUTRIMARKET_QA_URL || 'http://localhost:3000/qa/';
const CLIENT = { email: process.env.DEMO_CLIENT_EMAIL || 'cliente@nutrimarket.test', password: process.env.DEMO_CLIENT_PASSWORD || 'Cliente123!' };

describe('NutriMarket QA Console - Selenium + Page Object Model', function () {
  this.timeout(60000);
  let driver, loginPage, catalogPage;

  beforeEach(async () => {
    driver = await buildDriver();
    loginPage = new LoginPage(driver, URL);
    catalogPage = new CatalogPage(driver, URL);
    await loginPage.open();
  });
  afterEach(async () => { if (driver) await driver.quit(); });

  it('UI-01 muestra el formulario de inicio de sesión', async () => {
    assert.equal(await loginPage.isVisible(), true);
    assert.equal(await loginPage.title(), 'Inicio de sesión');
    assert.equal(await loginPage.submitButtonText(), 'Ingresar');
  });

  it('UI-02 muestra error con contraseña incorrecta', async () => {
    await loginPage.login(CLIENT.email, 'no-es-correcta');
    assert.match(await loginPage.waitForMessageContaining('incorrectos'), /incorrectos/i);
    assert.equal(await loginPage.isVisible(), true);
  });

  it('UI-03 muestra error con un usuario que no existe', async () => {
    await loginPage.login('nadie@nutrimarket.test', 'Cualquiera123!');
    assert.match(await loginPage.waitForMessageContaining('incorrectos'), /incorrectos/i);
  });

  it('UI-04 login correcto muestra bienvenida y catálogo con productos', async () => {
    await loginPage.login(CLIENT.email, CLIENT.password);
    await catalogPage.waitUntilLoaded();
    assert.match(await catalogPage.welcomeText(), /Sesión iniciada/);
    assert.ok((await catalogPage.productCount()) >= 1);
  });

  it('UI-05 cada producto del catálogo muestra su stock', async () => {
    await loginPage.login(CLIENT.email, CLIENT.password);
    await catalogPage.waitUntilLoaded();
    const labels = await catalogPage.stockLabels();
    assert.ok(labels.length >= 1);
    labels.forEach(l => assert.match(l, /^Stock: \d+$/));
  });

  it('UI-06 cerrar sesión vuelve al login y oculta el catálogo', async () => {
    await loginPage.login(CLIENT.email, CLIENT.password);
    await catalogPage.waitUntilLoaded();
    await catalogPage.logout();
    assert.equal(await loginPage.isVisible(), true);
    assert.equal(await catalogPage.productCount(), 0);
  });
});
