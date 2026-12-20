"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Messages = void 0;
const attributes_1 = require("./attributes");
const TYPED_MESSAGE_RULES = new Set([
    'min',
    'max',
    'size',
    'between',
    'gt',
    'gte',
    'lt',
    'lte',
]);
class Messages {
    constructor(lang, messages, customMessages = {}) {
        this.attributeNames = {};
        this.attributeFormatter = attributes_1.defaultAttributeFormatter;
        this.lang = lang;
        this.messages = messages;
        this.customMessages = customMessages;
    }
    setAttributeNames(attributes) {
        this.attributeNames = { ...attributes };
    }
    setAttributeFormatter(func) {
        this.attributeFormatter = func;
    }
    getAttributeName(attribute) {
        if (Object.prototype.hasOwnProperty.call(this.attributeNames, attribute)) {
            return this.attributeNames[attribute];
        }
        const langAttrs = this.messages.attributes;
        if (langAttrs &&
            typeof langAttrs === 'object' &&
            Object.prototype.hasOwnProperty.call(langAttrs, attribute)) {
            return langAttrs[attribute];
        }
        return this.attributeFormatter(attribute);
    }
    /**
     * Render the final error message for a failed attribute and rule.
     */
    render(attribute, rule, isNumeric, explicitMessage) {
        const template = explicitMessage ?? this.getMessageTemplate(attribute, rule, isNumeric);
        return this.replacePlaceholders(template, attribute, rule);
    }
    getMessageTemplate(attribute, rule, isNumeric) {
        const valueType = isNumeric ? 'numeric' : 'string';
        // 1. Exact custom message: "rule.attribute" (e.g. "required.email")
        const exactKey = `${rule.name}.${attribute}`;
        if (Object.prototype.hasOwnProperty.call(this.customMessages, exactKey)) {
            return this.resolveTemplate(this.customMessages[exactKey], valueType);
        }
        // 2. Wildcard custom message: e.g. "required.users.*.email" matching "users.0.email"
        const wildcardMatch = this.findWildcardCustomMessage(rule.name, attribute);
        if (wildcardMatch !== undefined) {
            return this.resolveTemplate(wildcardMatch, valueType);
        }
        // 3. Rule-level custom message (string or { numeric, string })
        if (Object.prototype.hasOwnProperty.call(this.customMessages, rule.name)) {
            const customEntry = this.customMessages[rule.name];
            if (typeof customEntry === 'string') {
                return customEntry;
            }
            if (customEntry && typeof customEntry === 'object') {
                if (customEntry[valueType]) {
                    return customEntry[valueType];
                }
            }
        }
        // 4. Language default message
        const langEntry = this.messages[rule.name];
        if (langEntry !== undefined) {
            return this.resolveTemplate(langEntry, valueType);
        }
        // 5. Fallback default message
        const def = this.messages.def;
        return typeof def === 'string'
            ? def
            : 'The :attribute attribute has errors.';
    }
    resolveTemplate(entry, valueType) {
        if (typeof entry === 'string') {
            return entry;
        }
        if (entry && typeof entry === 'object') {
            return (entry[valueType] ??
                entry.string ??
                entry.numeric ??
                'The :attribute attribute has errors.');
        }
        return 'The :attribute attribute has errors.';
    }
    findWildcardCustomMessage(ruleName, attribute) {
        const prefix = `${ruleName}.`;
        for (const [key, value] of Object.entries(this.customMessages)) {
            if (!key.startsWith(prefix) || !key.includes('*')) {
                continue;
            }
            const patternAttr = key.slice(prefix.length);
            const regexStr = '^' +
                patternAttr
                    .split('.')
                    .map((seg) => seg === '*'
                    ? '[^.]+'
                    : seg.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
                    .join('\\.') +
                '$';
            if (new RegExp(regexStr).test(attribute)) {
                return value;
            }
        }
        return undefined;
    }
    replacePlaceholders(template, attribute, rule) {
        let message = template.replace(/:attribute/g, this.getAttributeName(attribute));
        const handler = attributes_1.replacements[rule.name];
        if (handler) {
            message = handler(message, rule, (attr) => this.getAttributeName(attr));
        }
        else if (rule.value !== undefined) {
            const replacementVal = Array.isArray(rule.value)
                ? rule.value.join(', ')
                : String(rule.value);
            message = message.replace(new RegExp(`:${rule.name}`, 'g'), replacementVal);
        }
        // Also replace :size / :min / :max / :digits if used directly
        if (TYPED_MESSAGE_RULES.has(rule.name) && rule.value !== undefined) {
            const valStr = Array.isArray(rule.value)
                ? rule.value.join(', ')
                : String(rule.value);
            message = message.replace(new RegExp(`:${rule.name}`, 'g'), valStr);
        }
        return message;
    }
}
exports.Messages = Messages;
//# sourceMappingURL=messages.js.map