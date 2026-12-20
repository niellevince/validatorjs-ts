"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.replacements = exports.defaultAttributeFormatter = void 0;
const defaultAttributeFormatter = (attribute) => attribute.replace(/_/g, ' ');
exports.defaultAttributeFormatter = defaultAttributeFormatter;
function toParamList(value) {
    if (Array.isArray(value)) {
        return value.map(String);
    }
    if (typeof value === 'string') {
        return value.split(',');
    }
    if (value === undefined || value === null) {
        return [];
    }
    return [String(value)];
}
exports.replacements = {
    between(template, rule) {
        const [min = '', max = ''] = toParamList(rule.value);
        return template.replace(':min', min).replace(':max', max);
    },
    digits_between(template, rule) {
        const [min = '', max = ''] = toParamList(rule.value);
        return template.replace(':min', min).replace(':max', max);
    },
    required_if(template, rule, getAttributeName) {
        const [other = '', value = ''] = toParamList(rule.value);
        return template
            .replace(':other', getAttributeName(other))
            .replace(':value', value);
    },
    required_unless(template, rule, getAttributeName) {
        const [other = '', value = ''] = toParamList(rule.value);
        return template
            .replace(':other', getAttributeName(other))
            .replace(':value', value);
    },
    required_with(template, rule, getAttributeName) {
        const fields = toParamList(rule.value).map(getAttributeName);
        return template
            .replace(':field', fields.join(', '))
            .replace(':fields', fields.join(', '));
    },
    required_with_all(template, rule, getAttributeName) {
        const fields = toParamList(rule.value).map(getAttributeName);
        return template
            .replace(':fields', fields.join(', '))
            .replace(':field', fields.join(', '));
    },
    required_without(template, rule, getAttributeName) {
        const fields = toParamList(rule.value).map(getAttributeName);
        return template
            .replace(':field', fields.join(', '))
            .replace(':fields', fields.join(', '));
    },
    required_without_all(template, rule, getAttributeName) {
        const fields = toParamList(rule.value).map(getAttributeName);
        return template
            .replace(':fields', fields.join(', '))
            .replace(':field', fields.join(', '));
    },
    same(template, rule, getAttributeName) {
        return template.replace(':same', getAttributeName(String(rule.value ?? '')));
    },
    different(template, rule, getAttributeName) {
        return template.replace(':different', getAttributeName(String(rule.value ?? '')));
    },
    after(template, rule, getAttributeName) {
        return template.replace(':after', getAttributeName(String(rule.value ?? '')));
    },
    after_or_equal(template, rule, getAttributeName) {
        return template.replace(':after_or_equal', getAttributeName(String(rule.value ?? '')));
    },
    before(template, rule, getAttributeName) {
        return template.replace(':before', getAttributeName(String(rule.value ?? '')));
    },
    before_or_equal(template, rule, getAttributeName) {
        return template.replace(':before_or_equal', getAttributeName(String(rule.value ?? '')));
    },
    starts_with(template, rule) {
        return template.replace(':values', toParamList(rule.value).join(', '));
    },
    ends_with(template, rule) {
        return template.replace(':values', toParamList(rule.value).join(', '));
    },
    gt(template, rule, getAttributeName) {
        return template.replace(':gt', getAttributeName(String(rule.value ?? '')));
    },
    gte(template, rule, getAttributeName) {
        return template.replace(':gte', getAttributeName(String(rule.value ?? '')));
    },
    lt(template, rule, getAttributeName) {
        return template.replace(':lt', getAttributeName(String(rule.value ?? '')));
    },
    lte(template, rule, getAttributeName) {
        return template.replace(':lte', getAttributeName(String(rule.value ?? '')));
    },
};
//# sourceMappingURL=attributes.js.map