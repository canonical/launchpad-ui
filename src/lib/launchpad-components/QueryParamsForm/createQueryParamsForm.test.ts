import { numCodec, strCodec, superhref } from "@canonical/superhref";
import type { Codec, SuperhrefSchema } from "@canonical/superhref";
import { afterEach, describe, expect, it, vi } from "vitest";
import { paginationCodecs } from "#lib/codecs/paginationCodecs.js";
import { createQueryParamsForm } from "./createQueryParamsForm.js";
import type { FormDataEntries } from "./createQueryParamsForm.js";
import type { QueryParam, QueryParamsFormSchema } from "./types.js";

const schema = superhref({
  "binary-package": strCodec(),
  sort: strCodec(),
  view: strCodec({ default: "all" }),
  series: strCodec(),
  ...paginationCodecs({ defaultSize: 25, maxSize: 100 }),
});

const url = "https://example.test/ubuntu/+source?sort=series&page=3&utm=x";

afterEach(() => vi.restoreAllMocks());

describe("createQueryParamsForm", () => {
  it("keeps every param not owned by the form", () => {
    expect(
      submit({
        schema,
        url,
        formOwnedParams: ["page-size", "page"],
        formInputs: [],
      }),
    ).toBe("?sort=series&utm=x");
  });

  it("drops an owned value that serializes to the default", () => {
    expect(
      submit({
        schema,
        url,
        formOwnedParams: ["page-size", "page"],
        formInputs: [["page-size", "25"]],
      }),
    ).toBe("?sort=series&utm=x");
  });

  it("writes a submitted owned value and removes an owned param the form did not submit", () => {
    expect(
      submit({
        schema,
        url,
        formOwnedParams: ["page-size", "page"],
        formInputs: [["page-size", "50"]],
      }),
    ).toBe("?sort=series&utm=x&page-size=50");
  });

  it("replaces an owned param and keeps the others", () => {
    expect(
      submit({
        schema,
        url,
        formOwnedParams: ["page"],
        formInputs: [["page", "4"]],
      }),
    ).toBe("?sort=series&utm=x&page=4");
  });

  it("keeps repeated params not owned by the form in their original order", () => {
    expect(
      submit({
        schema,
        url: "https://example.test/ubuntu/+source?series=one&utm=a&series=two&sort=series&utm=b&page=3",
        formOwnedParams: ["page"],
        formInputs: [["page", "4"]],
      }),
    ).toBe("?series=one&utm=a&series=two&sort=series&utm=b&page=4");
  });

  it("preserves order of all params, even ones outside of schema", () => {
    expect(
      submit({
        schema: superhref({ bugs: { q: strCodec() } }),
        url: "https://example.test/app?bugs.tag=a&bugs.tag=b&utm=x",
        formOwnedParams: ["bugs"],
        formInputs: [
          ["bugs.tag", "a"],
          ["bugs.tag", "b"],
          ["bugs.q", "crash"],
        ],
      }),
    ).toBe("?utm=x&bugs.tag=a&bugs.tag=b&bugs.q=crash");
  });

  it("leaves an input for a param not owned by the form as submitted", () => {
    expect(
      submit({
        schema,
        url: "https://example.test/ubuntu/+source?series=one&series=&series=two",
        formOwnedParams: ["page"],
        formInputs: [
          ["series", "changed"],
          ["page", "004"],
        ],
      }),
    ).toBe("?series=one&series=&series=two&series=changed&page=4");
  });

  it("does not normalize or drop defaults of inputs not owned by the form", () => {
    expect(
      submit({
        schema,
        url,
        formOwnedParams: ["page"],
        formInputs: [
          ["series", ""],
          ["series", "changed"],
          ["view", "all"],
          ["page-size", "0025"],
          ["page", "004"],
        ],
      }),
    ).toBe(
      "?sort=series&utm=x&series=&series=changed&view=all&page-size=0025&page=4",
    );
  });

  it("leaves every submitted value unchanged when the form owns no params", () => {
    expect(
      submit({
        schema,
        url,
        formOwnedParams: [],
        formInputs: [
          ["page", "004"],
          ["series", "changed"],
        ],
      }),
    ).toBe("?sort=series&page=3&utm=x&page=004&series=changed");
  });

  it("canonicalizes owned values through the codecs", () => {
    expect(
      submit({
        schema,
        url,
        formOwnedParams: ["page-size", "page"],
        formInputs: [
          ["page-size", "500"],
          ["page", "007"],
        ],
      }),
    ).toBe("?sort=series&utm=x&page-size=100&page=7");
  });

  it("reads the first of repeated inputs for an owned param", () => {
    expect(
      submit({
        schema,
        url,
        formOwnedParams: ["page"],
        formInputs: [
          ["page", "3"],
          ["page", "9"],
        ],
      }),
    ).toBe("?sort=series&utm=x&page=3");
  });

  it("removes an owned param the form did not submit", () => {
    expect(
      submit({
        schema,
        url: "https://example.test/ubuntu/+source?binary-package=zsh&page=2",
        formOwnedParams: ["binary-package"],
        formInputs: [],
      }),
    ).toBe("?page=2");
  });

  it("does not serialize a fallback for an owned param the form did not submit", () => {
    const fallbackCodec: Codec<string> = {
      parse: (raw) => (raw === null ? "fallback" : raw),
      serialize: (value) => value,
    };

    expect(
      submit({
        schema: superhref({ panel: fallbackCodec }),
        url: "https://example.test/app?panel=bugs&utm=x",
        formOwnedParams: ["panel"],
        formInputs: [],
      }),
    ).toBe("?utm=x");
  });

  it("passes an input the schema does not know through untouched", () => {
    expect(
      submit({
        schema,
        url,
        formOwnedParams: ["page"],
        formInputs: [
          ["foo", "1"],
          ["page", "007"],
        ],
      }),
    ).toBe("?sort=series&utm=x&foo=1&page=7");
  });

  it("patches only the params that are owned by the form", () => {
    const patch = vi.spyOn(schema, "patch");

    submit({
      schema,
      url,
      formOwnedParams: ["page-size", "page"],
      formInputs: [
        ["series", "changed"],
        ["page-size", "50"],
      ],
    });

    expect(patch).toHaveBeenCalledExactlyOnceWith(new URL(url), {
      "page-size": 50,
      page: null,
    });
  });

  describe("sections", () => {
    const sectioned = superhref({
      panel: strCodec(),
      bugs: {
        page: numCodec({ default: 1, integer: true, min: 1 }),
        q: strCodec(),
      },
    });
    const sectionUrl =
      "https://example.test/app?panel=bugs&bugs.page=3&bugs.q=crash&utm=x";

    it("removes every key of an owned section the form did not submit", () => {
      expect(
        submit({
          schema: sectioned,
          url: sectionUrl,
          formOwnedParams: ["bugs"],
          formInputs: [],
        }),
      ).toBe("?panel=bugs&utm=x");
    });

    it("canonicalizes the submitted keys of an owned section", () => {
      expect(
        submit({
          schema: sectioned,
          url: sectionUrl,
          formOwnedParams: ["bugs"],
          formInputs: [["bugs.page", "007"]],
        }),
      ).toBe("?panel=bugs&utm=x&bugs.page=7");
    });

    it("canonicalizes an individually owned section key and keeps its siblings", () => {
      expect(
        submit({
          schema: sectioned,
          url: sectionUrl,
          formOwnedParams: ["bugs.page"],
          formInputs: [["bugs.page", "007"]],
        }),
      ).toBe("?panel=bugs&bugs.q=crash&utm=x&bugs.page=7");
    });

    it("removes an individually owned section key with a default when the form did not submit it", () => {
      expect(
        submit({
          schema: sectioned,
          url: sectionUrl,
          formOwnedParams: ["bugs.page"],
          formInputs: [],
        }),
      ).toBe("?panel=bugs&bugs.q=crash&utm=x");
    });

    it("leaves inputs in a section not owned by the form as submitted", () => {
      expect(
        submit({
          schema: sectioned,
          url: sectionUrl,
          formOwnedParams: ["panel"],
          formInputs: [["bugs.page", "009"]],
        }),
      ).toBe("?bugs.page=3&bugs.q=crash&utm=x&bugs.page=009");
    });

    it("leaves an input outside of schema as submitted in a section owned by the form", () => {
      expect(
        submit({
          schema: superhref({ bugs: { q: strCodec() } }),
          url: "https://example.test/app?bugs.tag=a&bugs.tag=b&utm=x",
          formOwnedParams: ["bugs"],
          formInputs: [
            ["bugs.tag", "a"],
            ["bugs.tag", "c"],
            ["bugs.q", "crash"],
          ],
        }),
      ).toBe("?utm=x&bugs.tag=a&bugs.tag=c&bugs.q=crash");
    });

    it("removes a param outside of schema the form did not submit from a section owned by the form", () => {
      expect(
        submit({
          schema: superhref({ bugs: { q: strCodec() } }),
          url: "https://example.test/app?bugs.tag=a&bugs.tag=b&utm=x",
          formOwnedParams: ["bugs"],
          formInputs: [["bugs.q", "crash"]],
        }),
      ).toBe("?utm=x&bugs.q=crash");
    });

    it("removes a section key the form did not submit when it submits a sibling", () => {
      expect(
        submit({
          schema: sectioned,
          url: sectionUrl,
          formOwnedParams: ["bugs"],
          formInputs: [["bugs.q", "crash"]],
        }),
      ).toBe("?panel=bugs&utm=x&bugs.q=crash");
    });
  });
});

function submit<S extends SuperhrefSchema>(given: {
  schema: QueryParamsFormSchema<S>;
  url: string;
  formOwnedParams: readonly QueryParam<S>[];
  formInputs: FormDataEntries;
}): string {
  const form = createQueryParamsForm(
    given.schema,
    new URL(given.url),
    given.formOwnedParams,
  );
  const submitted = new URLSearchParams([
    ...form.preserveParams,
    ...given.formInputs.map(([name, value]) => [name, value]),
  ]);

  for (const [name, values] of Object.entries(
    form.patch(Array.from(submitted)),
  )) {
    if (values.length === 0) {
      submitted.delete(name);
    } else {
      const [first, ...remaining] = values;
      submitted.set(name, first);
      for (const value of remaining) submitted.append(name, value);
    }
  }

  return `?${submitted.toString()}`;
}
