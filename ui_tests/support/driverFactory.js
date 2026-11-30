// Fábrica del WebDriver. Variables útiles:
//   SELENIUM_BROWSER=chrome|firefox (por defecto chrome)
//   HEADLESS=true  -> sin ventana (necesario en CI)
const { Builder } = require('selenium-webdriver');
const chrome = require('selenium-webdriver/chrome');
const firefox = require('selenium-webdriver/firefox');

async function buildDriver() {
  const browser = (process.env.SELENIUM_BROWSER || 'chrome').toLowerCase();
  const headless = String(process.env.HEADLESS || '').toLowerCase() === 'true';
  const builder = new Builder().forBrowser(browser);
  if (browser === 'chrome') {
    const o = new chrome.Options().addArguments('--window-size=1280,900');
    if (headless) o.addArguments('--headless=new', '--no-sandbox', '--disable-dev-shm-usage');
    builder.setChromeOptions(o);
  } else if (browser === 'firefox') {
    const o = new firefox.Options();
    if (headless) o.addArguments('-headless');
    if (process.env.FIREFOX_BINARY) o.setBinary(process.env.FIREFOX_BINARY);   // opcional
    builder.setFirefoxOptions(o);
    if (process.env.GECKODRIVER_PATH) builder.setFirefoxService(new firefox.ServiceBuilder(process.env.GECKODRIVER_PATH)); // opcional
  }
  return builder.build();
}
module.exports = { buildDriver };
