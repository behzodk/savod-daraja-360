import { describe, expect, it } from "vitest";

import { UNSUPPORTED_BROWSER_SCRIPT } from "./unsupported";

function run(regExp: typeof RegExp) {
  const shown: string[] = [];
  const element = () => ({
    style: {},
    setAttribute() {},
    appendChild(child: { text?: string }) {
      if (child.text) shown.push(child.text);
    },
  });
  const document = {
    createElement: element,
    createTextNode: (text: string) => ({ text }),
    body: { insertBefore() {} },
    addEventListener: (_: string, listener: () => void) => listener(),
  };
  new Function("document", "RegExp", UNSUPPORTED_BROWSER_SCRIPT)(document, regExp);
  return shown;
}

describe("unsupported browser message", () => {
  it("shows Uzbek and English where lookbehind fails", () => {
    const old = function () {
      throw new SyntaxError("invalid group specifier name");
    } as unknown as typeof RegExp;
    const shown = run(old);
    expect(shown).toHaveLength(2);
    expect(shown[0]).toContain("eskirgan");
    expect(shown[1]).toContain("too old");
  });

  it("stays silent elsewhere", () => {
    expect(run(RegExp)).toEqual([]);
  });

  it("uses no syntax an old browser cannot read", () => {
    expect(UNSUPPORTED_BROWSER_SCRIPT).not.toMatch(/=>|\b(let|const)\b|`|\?\.|\?\?/);
  });
});
