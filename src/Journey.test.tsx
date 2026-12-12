import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import Journey from "./Journey";

describe("How it works journey section", () => {
  it("renders the heading, audience line and five numbered steps", () => {
    const html = renderToStaticMarkup(<Journey />);
    expect(html).toContain("How it works");
    expect(html).toContain("Who it is for");
    expect(html).toContain("a freelancer or small business owner");
    expect(html.match(/<li/g)).toHaveLength(5);
    for (const title of [
      "Enter the details",
      "List the work",
      "Check the document",
      "Save and print",
      "Track the money",
    ]) {
      expect(html).toContain(title);
    }
  });
});
