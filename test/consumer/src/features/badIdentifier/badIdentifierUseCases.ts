export type BadIdentifierUseCasesOptions = { retries: number };

export class BadIdentifierUseCases {
  private readonly options: BadIdentifierUseCasesOptions;

  constructor(options: BadIdentifierUseCasesOptions) {
    this.options = options;
  }
}

export function newBadIdentifierUseCases(
  options: BadIdentifierUseCasesOptions,
): BadIdentifierUseCases {
  return new BadIdentifierUseCases(options);
}
