import { ValidationErrorsMap } from './types';
export declare class Errors {
    errors: ValidationErrorsMap;
    /**
     * Add a new error message for an attribute.
     */
    add(attribute: string, message: string): void;
    /**
     * Return an array of error messages for an attribute, or an empty array.
     */
    get(attribute: string): string[];
    /**
     * Return the first error message for an attribute, or false if none exist.
     */
    first(attribute: string): string | false;
    /**
     * Return all error messages keyed by attribute.
     */
    all(): ValidationErrorsMap;
    /**
     * Determine if error messages exist for an attribute.
     */
    has(attribute: string): boolean;
    /**
     * Determine if an attribute has no error messages.
     */
    missed(attribute: string): boolean;
    /**
     * Total count of error messages across all attributes.
     */
    get errorCount(): number;
}
//# sourceMappingURL=errors.d.ts.map