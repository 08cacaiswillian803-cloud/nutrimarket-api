// Page Object de la pantalla de inicio de sesión (/qa/).
// Usa los tres tipos de localizadores pedidos: ID, CSS y XPath.
const { By, until } = require('selenium-webdriver');
const BasePage = require('./BasePage');

class LoginPage extends BasePage {
  locators = {
    emailInput: By.id('email'),                                        // ID
    passwordInput: By.id('password'),                                  // ID
    submitButton: By.css('#loginForm button[type="submit"]'),          // CSS
    panel: By.css('[data-testid="login-panel"]'),                      // CSS
    message: By.xpath('//p[@id="message" and @role="alert"]'),         // XPath
    title: By.xpath('//section[@id="loginPanel"]//h2')                 // XPath
  };

  async isVisible() { return this.isDisplayed(this.locators.panel); }
  async title() { return this.text(this.locators.title); }
  async submitButtonText() { return this.text(this.locators.submitButton); }
  async fillCredentials(email, password) {
    await this.type(this.locators.emailInput, email);
    await this.type(this.locators.passwordInput, password);
  }
  async submit() { await this.click(this.locators.submitButton); }
  async login(email, password) { await this.fillCredentials(email, password); await this.submit(); }
  async waitForMessageContaining(fragment, timeout = 8000) {
    const el = await this.find(this.locators.message);
    await this.driver.wait(until.elementTextContains(el, fragment), timeout);
    return el.getText();
  }
}
module.exports = LoginPage;
