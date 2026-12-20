"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Lang = void 0;
const en_1 = require("./lang/en");
function deepCloneMessages(messages) {
    const result = {};
    for (const [key, value] of Object.entries(messages)) {
        if (value && typeof value === 'object') {
            result[key] = { ...value };
        }
        else if (value !== undefined) {
            result[key] = value;
        }
    }
    return result;
}
class Lang {
    static getDefaultLang() {
        return this.defaultLang;
    }
    static setDefaultLang(lang) {
        this.defaultLang = lang;
    }
    static setMessages(lang, messages) {
        this.store[lang] = deepCloneMessages(messages);
    }
    static getMessages(lang) {
        const existing = this.store[lang];
        if (existing) {
            return existing;
        }
        return this.store[this.defaultLang] ?? this.store.en;
    }
    static setRuleMessage(rule, message) {
        if (!this.store[this.defaultLang]) {
            this.store[this.defaultLang] = deepCloneMessages(en_1.en);
        }
        this.store[this.defaultLang][rule] = message;
    }
}
exports.Lang = Lang;
Lang.defaultLang = 'en';
Lang.store = {
    en: deepCloneMessages(en_1.en),
};
//# sourceMappingURL=lang.js.map