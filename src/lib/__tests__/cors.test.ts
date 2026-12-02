import { expect, it } from "vitest";
import { corsHeaders, parseOrigins } from "@/lib/cors";

const allowed = parseOrigins("https://the-margin.web.app");

it("lets in exactly the listed address", () => {
  expect(corsHeaders("https://the-margin.web.app", allowed)["Access-Control-Allow-Origin"]).toBe("https://the-margin.web.app");
});
it("refuses everyone else, including lookalikes", () => {
  for (const origin of [null, "null", "*", "http://the-margin.web.app", "https://the-margin.web.app.evil.com", "https://evil.com", "https://x.the-margin.web.app"]) expect(corsHeaders(origin, allowed)).toEqual({});
});
it("a missing or careless setting allows nobody", () => {
  for (const setting of [undefined, "", "*", "the-margin.web.app", "https://a.app/path", "null"]) expect(parseOrigins(setting)).toEqual([]);
  expect(parseOrigins("https://a.app, https://b.app")).toEqual(["https://a.app", "https://b.app"]);
});
it("never allows cookies to be sent along", () => {
  expect(corsHeaders("https://the-margin.web.app", allowed)).not.toHaveProperty("Access-Control-Allow-Credentials");
});
