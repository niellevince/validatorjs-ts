import { ValidationErrorsMap } from './types';

export class Errors {
  public errors: ValidationErrorsMap = {};

  /**
   * Add a new error message for an attribute.
   */
  public add(attribute: string, message: string): void {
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
  public get(attribute: string): string[] {
    if (this.has(attribute)) {
      return this.errors[attribute];
    }

    return [];
  }

  /**
   * Return the first error message for an attribute, or false if none exist.
   */
  public first(attribute: string): string | false {
    if (this.has(attribute)) {
      return this.errors[attribute][0];
    }

    return false;
  }

  /**
   * Return all error messages keyed by attribute.
   */
  public all(): ValidationErrorsMap {
    return this.errors;
  }

  /**
   * Determine if error messages exist for an attribute.
   */
  public has(attribute: string): boolean {
    return Object.prototype.hasOwnProperty.call(this.errors, attribute);
  }

  /**
   * Determine if an attribute has no error messages.
   */
  public missed(attribute: string): boolean {
    return !this.has(attribute);
  }

  /**
   * Total count of error messages across all attributes.
   */
  public get errorCount(): number {
    return Object.values(this.errors).reduce(
      (total, messages) => total + messages.length,
      0
    );
  }
}
