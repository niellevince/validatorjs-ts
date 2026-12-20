"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.RuleRegistry = exports.builtinRules = exports.IMPLICIT_BUILTIN_RULES = void 0;
exports.isFilled = isFilled;
exports.isNumericValue = isNumericValue;
exports.parseValidDate = parseValidDate;
const EMAIL_REGEX = /^(([^<>()[\]\\.,;:\s@"]+(\.[^<>()[\]\\.,;:\s@"]+)*)|(".+"))@((\[[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}])|(([a-zA-Z\-0-9]+\.)+[a-zA-Z]{2,}))$/;
const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const IPV4_REGEX = /^(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)(\.(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)){3}$/;
const IPV6_REGEX = /^(([0-9a-fA-F]{1,4}:){7}[0-9a-fA-F]{1,4}|([0-9a-fA-F]{1,4}:){1,7}:|([0-9a-fA-F]{1,4}:){1,6}:[0-9a-fA-F]{1,4}|([0-9a-fA-F]{1,4}:){1,5}(:[0-9a-fA-F]{1,4}){1,2}|([0-9a-fA-F]{1,4}:){1,4}(:[0-9a-fA-F]{1,4}){1,3}|([0-9a-fA-F]{1,4}:){1,3}(:[0-9a-fA-F]{1,4}){1,4}|([0-9a-fA-F]{1,4}:){1,2}(:[0-9a-fA-F]{1,4}){1,5}|[0-9a-fA-F]{1,4}:((:[0-9a-fA-F]{1,4}){1,6})|:((:[0-9a-fA-F]{1,4}){1,7}|:))$/;
const ISO_DATE_PREFIX = /^(\d{4})-(\d{2})-(\d{2})(?:$|T|\s)/;
function isFilled(value) {
    if (value === undefined || value === null) {
        return false;
    }
    if (typeof value === 'string') {
        return value.trim().length > 0;
    }
    if (Array.isArray(value)) {
        return value.length > 0;
    }
    return String(value).trim().length > 0;
}
function isNumericValue(value) {
    if (typeof value === 'number') {
        return Number.isFinite(value);
    }
    if (typeof value === 'string') {
        const trimmed = value.trim();
        if (trimmed === '') {
            return false;
        }
        return Number.isFinite(Number(trimmed));
    }
    return false;
}
function parseValidDate(value) {
    if (value instanceof Date) {
        return Number.isNaN(value.getTime()) ? null : value;
    }
    if (typeof value === 'number' && Number.isFinite(value)) {
        const d = new Date(value);
        return Number.isNaN(d.getTime()) ? null : d;
    }
    if (typeof value !== 'string') {
        return null;
    }
    const trimmed = value.trim();
    if (!trimmed) {
        return null;
    }
    // Strictly check YYYY-MM-DD calendar validity to prevent JS Date rollover (e.g. 2026-02-30)
    const isoMatch = ISO_DATE_PREFIX.exec(trimmed);
    if (isoMatch) {
        const year = Number(isoMatch[1]);
        const month = Number(isoMatch[2]);
        const day = Number(isoMatch[3]);
        const check = new Date(Date.UTC(year, month - 1, day));
        if (check.getUTCFullYear() !== year ||
            check.getUTCMonth() !== month - 1 ||
            check.getUTCDate() !== day) {
            return null;
        }
    }
    const parsed = new Date(trimmed);
    return Number.isNaN(parsed.getTime()) ? null : parsed;
}
function getParamArray(requirement) {
    if (Array.isArray(requirement)) {
        return requirement.map(String);
    }
    if (typeof requirement === 'string') {
        return requirement.split(',');
    }
    if (requirement === undefined || requirement === null) {
        return [];
    }
    return [String(requirement)];
}
function resolveComparisonDate(requirement, context) {
    if (typeof requirement === 'string' && context.hasPath(requirement)) {
        return parseValidDate(context.getPathValue(requirement));
    }
    return parseValidDate(requirement);
}
exports.IMPLICIT_BUILTIN_RULES = new Set([
    'required',
    'required_if',
    'required_unless',
    'required_with',
    'required_with_all',
    'required_without',
    'required_without_all',
    'accepted',
    'present',
]);
exports.builtinRules = {
    required(value) {
        return isFilled(value);
    },
    required_if(value, requirement, _attribute, context) {
        const [otherField, ...expectedValues] = getParamArray(requirement);
        if (!otherField) {
            return true;
        }
        const otherVal = context.getPathValue(otherField);
        const matches = expectedValues.some((expected) => String(otherVal) === String(expected));
        return matches ? isFilled(value) : true;
    },
    required_unless(value, requirement, _attribute, context) {
        const [otherField, ...expectedValues] = getParamArray(requirement);
        if (!otherField) {
            return true;
        }
        const otherVal = context.getPathValue(otherField);
        const matches = expectedValues.some((expected) => String(otherVal) === String(expected));
        return !matches ? isFilled(value) : true;
    },
    required_with(value, requirement, _attribute, context) {
        const fields = getParamArray(requirement);
        const anyPresent = fields.some((f) => isFilled(context.getPathValue(f)));
        return anyPresent ? isFilled(value) : true;
    },
    required_with_all(value, requirement, _attribute, context) {
        const fields = getParamArray(requirement);
        const allPresent = fields.length > 0 &&
            fields.every((f) => isFilled(context.getPathValue(f)));
        return allPresent ? isFilled(value) : true;
    },
    required_without(value, requirement, _attribute, context) {
        const fields = getParamArray(requirement);
        const anyMissing = fields.some((f) => !isFilled(context.getPathValue(f)));
        return anyMissing ? isFilled(value) : true;
    },
    required_without_all(value, requirement, _attribute, context) {
        const fields = getParamArray(requirement);
        const allMissing = fields.length > 0 &&
            fields.every((f) => !isFilled(context.getPathValue(f)));
        return allMissing ? isFilled(value) : true;
    },
    present(_value, _requirement, attribute, context) {
        return context.hasPath(attribute);
    },
    accepted(value) {
        return (value === 'on' ||
            value === 'yes' ||
            value === 1 ||
            value === '1' ||
            value === true ||
            value === 'true');
    },
    after(value, requirement, _attribute, context) {
        const valDate = parseValidDate(value);
        const targetDate = resolveComparisonDate(requirement, context);
        if (!valDate || !targetDate) {
            return false;
        }
        return valDate.getTime() > targetDate.getTime();
    },
    after_or_equal(value, requirement, _attribute, context) {
        const valDate = parseValidDate(value);
        const targetDate = resolveComparisonDate(requirement, context);
        if (!valDate || !targetDate) {
            return false;
        }
        return valDate.getTime() >= targetDate.getTime();
    },
    before(value, requirement, _attribute, context) {
        const valDate = parseValidDate(value);
        const targetDate = resolveComparisonDate(requirement, context);
        if (!valDate || !targetDate) {
            return false;
        }
        return valDate.getTime() < targetDate.getTime();
    },
    before_or_equal(value, requirement, _attribute, context) {
        const valDate = parseValidDate(value);
        const targetDate = resolveComparisonDate(requirement, context);
        if (!valDate || !targetDate) {
            return false;
        }
        return valDate.getTime() <= targetDate.getTime();
    },
    alpha(value) {
        return typeof value === 'string' && /^[a-zA-Z]+$/.test(value);
    },
    alpha_dash(value) {
        return typeof value === 'string' && /^[a-zA-Z0-9_-]+$/.test(value);
    },
    alpha_num(value) {
        return typeof value === 'string' && /^[a-zA-Z0-9]+$/.test(value);
    },
    array(value) {
        return Array.isArray(value);
    },
    between(value, requirement, attribute, context) {
        const [minStr, maxStr] = getParamArray(requirement);
        const min = Number(minStr);
        const max = Number(maxStr);
        if (Number.isNaN(min) || Number.isNaN(max)) {
            return false;
        }
        const size = context.getSize(value, attribute);
        return size >= min && size <= max;
    },
    boolean(value) {
        return (value === true ||
            value === false ||
            value === 0 ||
            value === 1 ||
            value === '0' ||
            value === '1' ||
            value === 'true' ||
            value === 'false');
    },
    confirmed(value, _requirement, attribute, context) {
        const confirmationKey = `${attribute}_confirmation`;
        return value === context.getPathValue(confirmationKey);
    },
    date(value) {
        return parseValidDate(value) !== null;
    },
    digits(value, requirement) {
        const expected = Number(requirement);
        if (!Number.isInteger(expected) || expected < 0) {
            return false;
        }
        if (!isNumericValue(value)) {
            return false;
        }
        const str = String(value);
        return /^\d+$/.test(str) && str.length === expected;
    },
    digits_between(value, requirement) {
        const [minStr, maxStr] = getParamArray(requirement);
        const min = Number(minStr);
        const max = Number(maxStr);
        if (Number.isNaN(min) || Number.isNaN(max)) {
            return false;
        }
        if (!isNumericValue(value)) {
            return false;
        }
        const str = String(value);
        return /^\d+$/.test(str) && str.length >= min && str.length <= max;
    },
    different(value, requirement, _attribute, context) {
        const otherField = String(requirement ?? '');
        return value !== context.getPathValue(otherField);
    },
    distinct(value, _requirement, _attribute, context) {
        if (!context.wildcardValues) {
            return true;
        }
        let occurrences = 0;
        for (const item of context.wildcardValues) {
            if (item === value) {
                occurrences++;
            }
        }
        return occurrences <= 1;
    },
    email(value) {
        return typeof value === 'string' && EMAIL_REGEX.test(value);
    },
    ends_with(value, requirement) {
        if (typeof value !== 'string') {
            return false;
        }
        const suffixes = getParamArray(requirement);
        return suffixes.some((suffix) => value.endsWith(suffix));
    },
    gt(value, requirement, attribute, context) {
        const otherField = String(requirement ?? '');
        const otherVal = context.getPathValue(otherField);
        if (otherVal === undefined || otherVal === null) {
            return false;
        }
        return (context.getSize(value, attribute) > context.getSize(otherVal, otherField));
    },
    gte(value, requirement, attribute, context) {
        const otherField = String(requirement ?? '');
        const otherVal = context.getPathValue(otherField);
        if (otherVal === undefined || otherVal === null) {
            return false;
        }
        return (context.getSize(value, attribute) >= context.getSize(otherVal, otherField));
    },
    hex(value) {
        return typeof value === 'string' && /^[0-9a-f]+$/i.test(value);
    },
    in(value, requirement) {
        const allowed = Array.isArray(requirement)
            ? requirement
            : getParamArray(requirement);
        if (Array.isArray(value)) {
            return value.every((item) => allowed.some((candidate) => String(candidate) === String(item)));
        }
        return allowed.some((candidate) => String(candidate) === String(value));
    },
    integer(value) {
        if (typeof value === 'number') {
            return Number.isInteger(value);
        }
        if (typeof value === 'string') {
            const trimmed = value.trim();
            return /^-?\d+$/.test(trimmed);
        }
        return false;
    },
    ip(value) {
        return (typeof value === 'string' &&
            (IPV4_REGEX.test(value) || IPV6_REGEX.test(value)));
    },
    ipv4(value) {
        return typeof value === 'string' && IPV4_REGEX.test(value);
    },
    ipv6(value) {
        return typeof value === 'string' && IPV6_REGEX.test(value);
    },
    json(value) {
        if (typeof value !== 'string') {
            return false;
        }
        try {
            JSON.parse(value);
            return true;
        }
        catch {
            return false;
        }
    },
    lt(value, requirement, attribute, context) {
        const otherField = String(requirement ?? '');
        const otherVal = context.getPathValue(otherField);
        if (otherVal === undefined || otherVal === null) {
            return false;
        }
        return (context.getSize(value, attribute) < context.getSize(otherVal, otherField));
    },
    lte(value, requirement, attribute, context) {
        const otherField = String(requirement ?? '');
        const otherVal = context.getPathValue(otherField);
        if (otherVal === undefined || otherVal === null) {
            return false;
        }
        return (context.getSize(value, attribute) <= context.getSize(otherVal, otherField));
    },
    max(value, requirement, attribute, context) {
        const max = Number(requirement);
        if (Number.isNaN(max)) {
            return false;
        }
        return context.getSize(value, attribute) <= max;
    },
    min(value, requirement, attribute, context) {
        const min = Number(requirement);
        if (Number.isNaN(min)) {
            return false;
        }
        return context.getSize(value, attribute) >= min;
    },
    not_in(value, requirement) {
        const disallowed = Array.isArray(requirement)
            ? requirement
            : getParamArray(requirement);
        if (Array.isArray(value)) {
            return value.every((item) => !disallowed.some((candidate) => String(candidate) === String(item)));
        }
        return !disallowed.some((candidate) => String(candidate) === String(value));
    },
    numeric(value) {
        return isNumericValue(value);
    },
    regex(value, requirement) {
        if (typeof value !== 'string' && typeof value !== 'number') {
            return false;
        }
        let regex;
        if (requirement instanceof RegExp) {
            regex = requirement;
        }
        else if (typeof requirement === 'string') {
            const match = /^\/(.+)\/([gimsuy]*)$/.exec(requirement);
            if (match) {
                regex = new RegExp(match[1], match[2]);
            }
            else {
                regex = new RegExp(requirement);
            }
        }
        else {
            return false;
        }
        return regex.test(String(value));
    },
    same(value, requirement, _attribute, context) {
        const otherField = String(requirement ?? '');
        return value === context.getPathValue(otherField);
    },
    size(value, requirement, attribute, context) {
        const expected = Number(requirement);
        if (Number.isNaN(expected)) {
            return false;
        }
        return context.getSize(value, attribute) === expected;
    },
    starts_with(value, requirement) {
        if (typeof value !== 'string') {
            return false;
        }
        const prefixes = getParamArray(requirement);
        return prefixes.some((prefix) => value.startsWith(prefix));
    },
    string(value) {
        return typeof value === 'string';
    },
    url(value) {
        if (typeof value !== 'string') {
            return false;
        }
        try {
            const parsed = new URL(value);
            return (parsed.protocol === 'http:' ||
                parsed.protocol === 'https:' ||
                parsed.protocol === 'ftp:');
        }
        catch {
            return false;
        }
    },
    uuid(value) {
        return typeof value === 'string' && UUID_REGEX.test(value);
    },
    // Marker rules handled directly in Validator loop
    sometimes() {
        return true;
    },
    nullable() {
        return true;
    },
};
class RuleRegistry {
    static register(name, fn, implicit = false) {
        this.customRules[name] = { fn, async: false, implicit };
    }
    static registerAsync(name, fn, implicit = false) {
        this.customRules[name] = { fn, async: true, implicit };
    }
    static unregister(name) {
        delete this.customRules[name];
    }
    static getCustom(name) {
        return this.customRules[name];
    }
    static isAsync(name) {
        return Boolean(this.customRules[name]?.async);
    }
    static isImplicit(name) {
        if (exports.IMPLICIT_BUILTIN_RULES.has(name)) {
            return true;
        }
        return Boolean(this.customRules[name]?.implicit);
    }
}
exports.RuleRegistry = RuleRegistry;
RuleRegistry.customRules = {};
//# sourceMappingURL=rules.js.map