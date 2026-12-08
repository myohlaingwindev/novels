import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, test } from "vitest";
import { Dropdown } from "@/components/dropdown";

const options = [
  { value: "", label: "All roles" },
  { value: "author", label: "Author" },
];

describe("Dropdown", () => {
  test("posts the default value under its name", () => {
    const html = renderToStaticMarkup(<Dropdown id="role" name="role" defaultValue="author" options={options} />);
    expect(html).toContain('<input type="hidden" name="role" value="author"/>');
    expect(html).toMatch(/aria-selected="true"[^>]*>Author</);
    expect(html).not.toContain("<select");
  });

  test("posts nothing without a name, and nothing when disabled", () => {
    expect(renderToStaticMarkup(<Dropdown id="role" options={options} />)).not.toContain("<input");
    const disabled = renderToStaticMarkup(<Dropdown id="role" name="role" disabled options={options} />);
    expect(disabled).toMatch(/<input type="hidden"[^>]* disabled=""/);
  });
});
