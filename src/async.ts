export class AsyncResolvers {
  private onFailedOne: (attribute: string, message?: string) => void;
  private onPassedOne: () => void;
  private resolvers: Record<number, { attribute: string; resolved: boolean }> =
    {};
  private resolversCount = 0;
  private passed: number[] = [];
  private failed: number[] = [];
  private firing = false;

  constructor(
    onFailedOne: (attribute: string, message?: string) => void,
    onPassedOne: () => void
  ) {
    this.onFailedOne = onFailedOne;
    this.onPassedOne = onPassedOne;
  }

  public add(attribute: string): number {
    const index = this.resolversCount;
    this.resolvers[index] = { attribute, resolved: false };
    this.resolversCount++;
    return index;
  }

  public resolve(index: number): void {
    const resolver = this.resolvers[index];
    if (!resolver || resolver.resolved) {
      return;
    }
    resolver.resolved = true;
    this.passed.push(index);
    this.onPassedOne();
    this.checkComplete();
  }

  public reject(index: number, message?: string): void {
    const resolver = this.resolvers[index];
    if (!resolver || resolver.resolved) {
      return;
    }
    resolver.resolved = true;
    this.failed.push(index);
    this.onFailedOne(resolver.attribute, message);
    this.checkComplete();
  }

  public enableFiring(
    onAllPassed: () => void,
    onAnyFailed: () => void,
    hasInitialErrors: boolean
  ): void {
    this.firing = true;
    this.onAllPassedCallback = onAllPassed;
    this.onAnyFailedCallback = onAnyFailed;
    this.hasInitialErrors = hasInitialErrors;
    this.checkComplete();
  }

  private onAllPassedCallback?: () => void;
  private onAnyFailedCallback?: () => void;
  private hasInitialErrors = false;
  private fired = false;

  private checkComplete(): void {
    if (!this.firing || this.fired) {
      return;
    }
    if (this.passed.length + this.failed.length === this.resolversCount) {
      this.fired = true;
      if (this.failed.length === 0 && !this.hasInitialErrors) {
        this.onAllPassedCallback?.();
      } else {
        this.onAnyFailedCallback?.();
      }
    }
  }
}
