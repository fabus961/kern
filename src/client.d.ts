export type Type = 'num' | 'bool' | 'str' | 'num[]' | 'bool[]' | 'str[]';
export type Value = number | boolean | string | number[] | boolean[] | string[];
export type Values = Record<string, Value>;
export interface Diagnostic {
  code: string;
  path: string;
  message: string;
  node?: string;
  location?: {offset: number; byteOffset: number; line: number; column: number};
}
export type Result<T> = {ok: true; value: T} | {ok: false; error: Diagnostic};
export interface DocumentInfo {
  inputs: Record<string, Type>;
  outputs: Record<string, Type>;
  tests: number;
}
export interface Execution {
  out: Values;
  state?: Values;
  steps: number;
}
export function catalog(): {
  kern: 1;
  types: Type[];
  limits: Record<string,number>;
  ops: Record<string,string>;
};
export function checkText(source: string): Result<DocumentInfo>;
export function evaluate(source: string, input: Values, context?: {
  mock?: Record<string,unknown>;
  state?: Values;
}): Result<Execution>;
