// Page Object de la pantalla de catálogo (visible tras iniciar sesión).
const { By } = require('selenium-webdriver');
const BasePage = require('./BasePage');

class CatalogPage extends BasePage {
  locators = {
    panel: By.css('[data-testid="catalog-panel"]'),
    welcome: By.id('welcome'),
    productCards: By.css('#products .product'),
    logoutButton: By.id('logoutButton'),
    stockPills: By.css('#products .pill')
  };
  productBySku = (sku) => By.xpath(`//div[@id="products"]//small[normalize-space()="${sku}"]/ancestor::div[contains(@class,"product")]`);

  async waitUntilLoaded() { await this.waitVisible(this.locators.panel); return this; }
  async welcomeText() { return this.text(this.locators.welcome); }
  async productCount() { return (await this.driver.findElements(this.locators.productCards)).length; }
  async productNames() {
    const cards = await this.driver.findElements(this.locators.productCards);
    return Promise.all(cards.map(async c => (await c.findElement(By.css('strong')).getText())));
  }
  async hasProduct(sku) { return (await this.driver.findElements(this.productBySku(sku))).length > 0; }
  async stockLabels() {
    const pills = await this.driver.findElements(this.locators.stockPills);
    return Promise.all(pills.map(p => p.getText()));
  }
  async logout() { await this.click(this.locators.logoutButton); }
}
module.exports = CatalogPage;
