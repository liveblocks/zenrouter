import { describe, expect, test } from "vitest";

import { ErrorHandler } from "~/ErrorHandler.js";
import {
  abort,
  binary,
  html,
  HttpError,
  json,
  jsonArrayStream,
  ndjsonStream,
} from "~/responses/index.js";
import { ZenRouter } from "~/Router.js";

const req = new Request("http://localhost/");

function headersWithCookies(): Headers {
  const headers = new Headers({ "Cache-Control": "no-store" });
  headers.append("Set-Cookie", "a=1");
  headers.append("Set-Cookie", "b=2");
  return headers;
}

describe("custom headers", () => {
  test("json() keeps all headers from a Headers object", () => {
    const resp = json({ ok: true }, 200, headersWithCookies());
    expect(resp.headers.get("Cache-Control")).toBe("no-store");
    expect(resp.headers.getSetCookie()).toEqual(["a=1", "b=2"]);
    expect(resp.headers.get("Content-Type")).toBe(
      "application/json; charset=utf-8"
    );
  });

  test("html() keeps all headers from a Headers object", () => {
    const resp = html("<p>hi</p>", 200, headersWithCookies());
    expect(resp.headers.get("Cache-Control")).toBe("no-store");
    expect(resp.headers.getSetCookie()).toEqual(["a=1", "b=2"]);
    expect(resp.headers.get("Content-Type")).toBe("text/html; charset=utf-8");
  });

  test("binary() keeps all headers from a Headers object", () => {
    const resp = binary(new ArrayBuffer(1), 200, headersWithCookies());
    expect(resp.headers.get("Cache-Control")).toBe("no-store");
    expect(resp.headers.getSetCookie()).toEqual(["a=1", "b=2"]);
    expect(resp.headers.get("Content-Type")).toBe("application/octet-stream");
  });

  test("ndjsonStream() keeps all headers from a Headers object", () => {
    const resp = ndjsonStream([1], headersWithCookies());
    expect(resp.headers.get("Cache-Control")).toBe("no-store");
    expect(resp.headers.getSetCookie()).toEqual(["a=1", "b=2"]);
    expect(resp.headers.get("Content-Type")).toBe("application/x-ndjson");
  });

  test("jsonArrayStream() keeps all headers from a Headers object", () => {
    const resp = jsonArrayStream([1], headersWithCookies());
    expect(resp.headers.get("Cache-Control")).toBe("no-store");
    expect(resp.headers.getSetCookie()).toEqual(["a=1", "b=2"]);
    expect(resp.headers.get("Content-Type")).toBe(
      "application/json; charset=utf-8"
    );
  });

  test("default error handler keeps all headers from a thrown HttpError", async () => {
    const err = new HttpError(401, undefined, headersWithCookies());
    const resp = await new ErrorHandler().handle(err, { req });
    expect(resp.status).toBe(401);
    expect(resp.headers.get("Cache-Control")).toBe("no-store");
    expect(resp.headers.getSetCookie()).toEqual(["a=1", "b=2"]);
  });

  // 401 is supported by HttpError, 503 is not and takes the fallback path
  test.each([401, 503])("abort(%i) keeps all headers", async (status) => {
    const router = new ZenRouter({ authorize: () => true });
    router.route("GET /", () => abort(status, headersWithCookies()));

    const resp = await router.fetch(req);
    expect(resp.status).toBe(status);
    expect(resp.headers.get("Cache-Control")).toBe("no-store");
    expect(resp.headers.getSetCookie()).toEqual(["a=1", "b=2"]);
  });

  test("Content-Type cannot be overridden, regardless of casing", () => {
    const resp = json({ ok: true }, 200, { "content-type": "text/plain" });
    expect(resp.headers.get("Content-Type")).toBe(
      "application/json; charset=utf-8"
    );
  });

  test("does not modify the Headers object passed in", () => {
    const headers = new Headers({ "X-Custom": "value" });
    json({ ok: true }, 200, headers);
    expect([...headers]).toEqual([["x-custom", "value"]]);
  });
});
