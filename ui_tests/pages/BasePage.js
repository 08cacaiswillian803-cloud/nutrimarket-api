// Page Object Model: clase base con utilidades comunes (esperas explícitas, acciones).
const { until } = require('selenium-webdriver');

class BasePage {
  constructor(driver, baseUrl) { this.driver = driver; this.baseUrl = baseUrl; }
  async open() { await this.driver.get(this.baseUrl); return this; }
  async find(locator, timeout = 8000) {
    return this.driver.wait(until.elementLocated(locator), timeout);
  }
  async waitVisible(locator, timeout = 8000) {
    const el = await this.find(locator, timeout);
    await this.driver.wait(until.elementIsVisible(el), timeout);
    return el;
  }
  async type(locator, text) { const el = await this.find(locator); await el.clear(); await el.sendKeys(text); }
  async click(locator) { await (await this.find(locator)).click(); }
  async text(locator) { return (await this.find(locator)).getText(); }
  async isDisplayed(locator) { return (await this.find(locator)).isDisplayed(); }
}
module.exports = BasePage;
