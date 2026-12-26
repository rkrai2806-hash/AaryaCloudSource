import assert from "node:assert/strict";
import { after, test } from "node:test";
import config from "./next.config.ts";

const originalMode = process.env.NODE_ENV;
const originalApi = process.env.INTERNAL_API_URL;
after(() => {
  if (originalMode === undefined) delete process.env.NODE_ENV;
  else process.env.NODE_ENV = originalMode;
  if (originalApi === undefined) delete process.env.INTERNAL_API_URL;
  else process.env.INTERNAL_API_URL = originalApi;
});

test("development proxies API requests to the configured backend", async () => {
  process.env.NODE_ENV = "development";
  process.env.INTERNAL_API_URL = "http://127.0.0.1:4000/api/v1/";
  assert.deepEqual(await config.rewrites(), [
    { source: "/api/v1/:path*", destination: "http://127.0.0.1:4000/api/v1/:path*" },
  ]);
  delete process.env.INTERNAL_API_URL;
  assert.deepEqual(await config.rewrites(), [
    { source: "/api/v1/:path*", destination: "http://127.0.0.1:4000/api/v1/:path*" },
  ]);
});

test("production leaves API routing to the deployment", async () => {
  process.env.NODE_ENV = "production";
  assert.deepEqual(await config.rewrites(), []);
});
