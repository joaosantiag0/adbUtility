const en = require('./en.json');
const pt = require('./pt.json');
const es = require('./es.json');
const ja = require('./ja.json');
const zh = require('./zh.json');
const it = require('./it.json');

const locales = { en, pt, es, ja, zh, it };

let currentLocale = 'en';

function setLocale(locale) {
  if (locales[locale]) {
    currentLocale = locale;
  }
}

function getLocale() {
  return currentLocale;
}

function getAvailableLocales() {
  return Object.keys(locales);
}

function t(key, params = {}) {
  const dict = locales[currentLocale] || locales.en;
  let str = dict[key] || locales.en[key] || key;
  for (const [k, v] of Object.entries(params)) {
    str = str.replace(new RegExp(`\\{${k}\\}`, 'g'), v);
  }
  return str;
}

module.exports = { t, setLocale, getLocale, getAvailableLocales };
