import { bindRemoteForm } from "@canonical/svelte-ds-global-form";
import type { FormOwner } from "@canonical/svelte-ds-global-form";

/**
 * Pragma's `bindRemoteForm` for SvelteKit 3 remote forms.
 *
 * Kit 3 suffixes every posted name with `/<form id>` (`b:filters.ubuntuChange/abc`),
 * while `bindRemoteForm` targets Kit 2 names and would read the suffix as part of the
 * field path. This strips it, so fields can take their name from `field.as(type).name`.
 */
export function bindRemoteFormAdapter(
  form: Parameters<typeof bindRemoteForm>[0],
): FormOwner {
  const owner = bindRemoteForm(form);

  return {
    get values() {
      return owner.values;
    },
    getValue: (name) => owner.getValue?.(toFieldPath(name)),
    setValue: (name, value) => {
      owner.setValue(toFieldPath(name), value);
    },
    getError: (name) => owner.getError?.(toFieldPath(name)),
  };
}

function toFieldPath(name: string): string {
  const formIdStart = name.indexOf("/");
  return formIdStart === -1 ? name : name.slice(0, formIdStart);
}
