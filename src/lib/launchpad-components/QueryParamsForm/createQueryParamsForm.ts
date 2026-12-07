import type {
  SuperhrefParsed,
  SuperhrefPatchInput,
  SuperhrefSchema,
} from "@canonical/superhref";
import type { QueryParam, QueryParamsFormSchema } from "./types.js";

export type FormDataEntries = readonly (readonly [
  name: string,
  value: string,
])[];

export type FormDataPatch = Readonly<Record<string, readonly string[]>>;

export type QueryParamsFormBindings = {
  preserveParams: [name: string, value: string][];
  patch: (entries: FormDataEntries) => FormDataPatch;
};

export function createQueryParamsForm<S extends SuperhrefSchema>(
  schema: QueryParamsFormSchema<S>,
  url: URL,
  replaceParams: readonly QueryParam<S>[],
): QueryParamsFormBindings {
  return {
    preserveParams: Array.from(url.searchParams).filter(
      ([name]) => !replaceParams.some((key) => belongsTo(name, key)),
    ),
    patch: (entries) => {
      const submitted = new URL(url);
      submitted.search = String(
        new URLSearchParams(entries.map(([name, value]) => [name, value])),
      );

      const parsed = schema.parse(submitted);
      const formSubmittedValues = pickFormSubmittedValues(
        parsed,
        replaceParams,
        entries,
      );
      const patched = schema.patch(url, formSubmittedValues).searchParams;

      return pickChangedValues(patched, replaceParams, entries);
    },
  };
}

function pickFormSubmittedValues<S extends SuperhrefSchema>(
  parsed: SuperhrefParsed<S>,
  replaceParams: readonly QueryParam<S>[],
  entries: FormDataEntries,
): SuperhrefPatchInput<S> {
  return replaceParams.reduce(
    (acc, key) => {
      const [prefix, suffix] = key.split(".");
      const value = entries.some(([name]) => belongsTo(name, key))
        ? suffix
          ? parsed[prefix][suffix]
          : parsed[prefix]
        : null;

      if (suffix) {
        acc[prefix] = acc[prefix] ?? {};
        acc[prefix][suffix] = value;
      } else acc[prefix] = value;
      return acc;
    },
    {} as Record<string, Record<string, unknown>>,
  ) as SuperhrefPatchInput<S>;
}

function pickChangedValues(
  patched: URLSearchParams,
  replaceParams: readonly string[],
  entries: FormDataEntries,
): FormDataPatch {
  const names = new Set([...entries.map(([name]) => name), ...patched.keys()]);
  const patch: Record<string, readonly string[]> = {};
  for (const name of names) {
    if (!replaceParams.some((key) => belongsTo(name, key))) continue;
    const values = patched.getAll(name);
    if (!valuesMatch(valuesOf(entries, name), values)) {
      patch[name] = values;
    }
  }
  return patch;
}

function belongsTo(name: string, key: string): boolean {
  return name === key || name.startsWith(`${key}.`);
}

function valuesOf(entries: FormDataEntries, name: string): string[] {
  return entries.flatMap(([entryName, value]) =>
    entryName === name ? [value] : [],
  );
}

function valuesMatch(
  current: readonly string[],
  values: readonly string[],
): boolean {
  return (
    values.length === current.length &&
    values.every((value, index) => value === current[index])
  );
}
