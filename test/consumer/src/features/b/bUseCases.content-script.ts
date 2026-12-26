// The use cases of the content-script surface, named for its runtime.
export type BContentScriptUseCasesOptions = { retries: number };

export class BContentScriptUseCases {
  // An overload's signature comes first, and the check reads the constructor with a body.
  constructor(options: BContentScriptUseCasesOptions);
  constructor({ retries: _retries }: BContentScriptUseCasesOptions) {}
}

export function newBContentScriptUseCases(
  options: BContentScriptUseCasesOptions,
): BContentScriptUseCases {
  return new BContentScriptUseCases(options);
}
