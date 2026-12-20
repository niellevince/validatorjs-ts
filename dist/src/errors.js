"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Errors = void 0;
class Errors {
    constructor() {
        this.errors = {};
    }
    /**
     * Add a new error message for an attribute.
     */
    add(attribute, message) {
        if (!this.has(attribute)) {
            this.errors[attribute] = [];
        }
        if (this.errors[attribute].indexOf(message) === -1) {
            this.errors[attribute].push(message);
        }
    }
    /**
     * Return an array of error messages for an attribute, or an empty array.
     */
    get(attribute) {
        if (this.has(attribute)) {
            return this.errors[attribute];
        }
        return [];
    }
    /**
     * Return the first error message for an attribute, or false if none exist.
     */
    first(attribute) {
        if (this.has(attribute)) {
            return this.errors[attribute][0];
        }
        return false;
    }
    /**
     * Return all error messages keyed by attribute.
     */
    all() {
        return this.errors;
    }
    /**
     * Determine if error messages exist for an attribute.
     */
    has(attribute) {
        return Object.prototype.hasOwnProperty.call(this.errors, attribute);
    }
    /**
     * Determine if an attribute has no error messages.
     */
    missed(attribute) {
        return !this.has(attribute);
    }
    /**
     * Total count of error messages across all attributes.
     */
    get errorCount() {
        return Object.values(this.errors).reduce((total, messages) => total + messages.length, 0);
    }
}
exports.Errors = Errors;
//# sourceMappingURL=errors.js.map