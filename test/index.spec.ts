import { assert, describe, it } from "vitest";
import fs from "fs";
import path from "path";
import JsonProcessor from "../src/index.js";

const processor = new JsonProcessor();

function roundTrip(filename: string) {
  const input = fs.readFileSync(path.join("test", "fixtures", filename), "utf-8");
  const doc = processor.parse(input);
  // TODO: improve verification for stricter data fidelity (e.g. type preservation)
  assert.equal(JSON.stringify(processor.parse(processor.stringify(doc))), JSON.stringify(doc));
}

function parseStringify(json: unknown): unknown {
  return JSON.parse(processor.stringify(processor.parse(JSON.stringify(json))));
}

describe("Fixture Round-trip", () => {
  it.each(["flat-object.json", "nested-arrays.json", "mixed-primitives.json", "object-as-value.json"])(
    "should round-trip %s",
    roundTrip,
  );
});

describe("Structural Logic", () => {
  it("handles double-dot array notation", () => {
    const input = { physics: [{ name: "Mechanics" }] };
    const output = parseStringify(input) as typeof input;

    assert.deepEqual(output, input);
    assert.isArray(output.physics);
    assert.equal(output.physics[0].name, "Mechanics");
  });

  it("handles nested arrays", () => {
    const input = { matrix: [[1, 2], [3, 4]] };
    const expected = { matrix: [["1", "2"], ["3", "4"]] };

    assert.deepEqual(parseStringify(input), expected);
    assert.isArray((parseStringify(input) as typeof expected).matrix[0]);
    assert.equal((parseStringify(input) as typeof expected).matrix[0][0], "1");
  });

  it("treats built-in property names as regular keys", () => {
    const payload = { constructor: { prototype: { text: "POLLUTED" } } };
    processor.stringify(processor.parse(JSON.stringify(payload)));
    assert.isUndefined(({} as any).text);
  });

  it("handles mixed objects and arrays", () => {
    const input = { users: [{ id: 1, tags: ["admin", "staff"] }, { id: 2, tags: ["user"] }] };
    const expected = { users: [{ id: "1", tags: ["admin", "staff"] }, { id: "2", tags: ["user"] }] };

    assert.deepEqual(parseStringify(input), expected);
  });
});
