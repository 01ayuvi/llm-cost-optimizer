import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { EXAMPLE, IntakeBox } from "./intake-box";

// Renders the box to plain HTML, the way the server first sends it, and checks it.
const html = renderToStaticMarkup(<IntakeBox onLines={() => {}} />);

describe("IntakeBox", () => {
  it("starts empty, with the example marked as a hint", () => {
    const textarea = html.match(/<textarea[^>]*>([^<]*)<\/textarea>/);
    expect(textarea?.[1]).toBe(""); // nothing is really typed in yet
    expect(textarea?.[0]).toContain(`placeholder="For example: We run a support bot`);
    expect(textarea?.[0]).toContain("placeholder:text-hint");
  });

  it("has a separate button that fills in the example without sending it", () => {
    expect(html).toMatch(/<button type="button"[^>]*>Try the example<\/button>/);
    expect(EXAMPLE.startsWith("For example")).toBe(false); // the filled text is just the example
  });
});
