import { ErrorMessageTemplate, LangMessages } from './types';
export declare class Lang {
    private static defaultLang;
    private static store;
    static getDefaultLang(): string;
    static setDefaultLang(lang: string): void;
    static setMessages(lang: string, messages: LangMessages): void;
    static getMessages(lang: string): LangMessages;
    static setRuleMessage(rule: string, message: ErrorMessageTemplate): void;
}
//# sourceMappingURL=lang.d.ts.map