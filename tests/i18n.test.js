const { t, setLocale, getLocale, getAvailableLocales } = require('../src/i18n');

describe('i18n', () => {
  afterEach(() => {
    setLocale('en');
  });

  describe('getLocale / setLocale', () => {
    test('default locale is en', () => {
      expect(getLocale()).toBe('en');
    });

    test('changes locale', () => {
      setLocale('pt');
      expect(getLocale()).toBe('pt');
    });

    test('ignores invalid locale', () => {
      setLocale('xx');
      expect(getLocale()).toBe('en');
    });
  });

  describe('getAvailableLocales', () => {
    test('returns all supported locales', () => {
      const locales = getAvailableLocales();
      expect(locales).toContain('en');
      expect(locales).toContain('pt');
      expect(locales).toContain('es');
      expect(locales).toContain('ja');
      expect(locales).toContain('zh');
      expect(locales).toContain('it');
    });
  });

  describe('t()', () => {
    test('returns English translation by default', () => {
      expect(t('popup.yes')).toBe('Yes');
      expect(t('popup.no')).toBe('No');
      expect(t('popup.save')).toBe('Save');
    });

    test('returns Portuguese translation', () => {
      setLocale('pt');
      expect(t('popup.yes')).toBe('Sim');
      expect(t('popup.no')).toBe('Nao');
      expect(t('popup.save')).toBe('Salvar');
    });

    test('returns Spanish translation', () => {
      setLocale('es');
      expect(t('popup.yes')).toBe('Si');
      expect(t('popup.no')).toBe('No');
    });

    test('returns Japanese translation', () => {
      setLocale('ja');
      expect(t('popup.yes')).toBe('はい');
      expect(t('popup.no')).toBe('いいえ');
    });

    test('returns Chinese translation', () => {
      setLocale('zh');
      expect(t('popup.yes')).toBe('是');
      expect(t('popup.no')).toBe('否');
    });

    test('returns Italian translation', () => {
      setLocale('it');
      expect(t('popup.yes')).toBe('Si');
      expect(t('popup.no')).toBe('No');
    });

    test('interpolates parameters', () => {
      const result = t('devices.connected', { name: 'MyPhone' });
      expect(result).toBe('MyPhone connected');
    });

    test('interpolates multiple parameters', () => {
      setLocale('pt');
      const result = t('install.done', { ok: '3', fail: '1' });
      expect(result).toBe('Concluido: 3 ok, 1 falha(s)');
    });

    test('returns key if translation not found', () => {
      expect(t('nonexistent.key')).toBe('nonexistent.key');
    });

    test('falls back to English for missing translation', () => {
      setLocale('pt');
      expect(t('popup.yes')).toBe('Sim');
    });

    test('works without params', () => {
      expect(t('popup.save')).toBe('Save');
    });
  });
});
