import { en } from './lang/en';
import { ErrorMessageTemplate, LangMessages } from './types';

function deepCloneMessages(messages: LangMessages): LangMessages {
  const result: LangMessages = {};
  for (const [key, value] of Object.entries(messages)) {
    if (value && typeof value === 'object') {
      result[key] = { ...value };
    } else if (value !== undefined) {
      result[key] = value;
    }
  }
  return result;
}

export class Lang {
  private static defaultLang = 'en';
  private static store: Record<string, LangMessages> = {
    en: deepCloneMessages(en),
  };

  public static getDefaultLang(): string {
    return this.defaultLang;
  }

  public static setDefaultLang(lang: string): void {
    this.defaultLang = lang;
  }

  public static setMessages(lang: string, messages: LangMessages): void {
    this.store[lang] = deepCloneMessages(messages);
  }

  public static getMessages(lang: string): LangMessages {
    const existing = this.store[lang];
    if (existing) {
      return existing;
    }
    return this.store[this.defaultLang] ?? this.store.en;
  }

  public static setRuleMessage(
    rule: string,
    message: ErrorMessageTemplate
  ): void {
    if (!this.store[this.defaultLang]) {
      this.store[this.defaultLang] = deepCloneMessages(en);
    }
    this.store[this.defaultLang][rule] = message;
  }
}
