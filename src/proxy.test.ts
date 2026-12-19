// No test here calls the real database: reportExists is a fake.

import { getRewrittenUrl, unstable_doesMiddlewareMatch } from "next/experimental/testing/server";
import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import MissingReportPage from "./app/missing-report/page";
import { reportExists } from "./lib/server/reports";
import { config, proxy } from "./proxy";

vi.mock("./lib/server/reports", () => ({ reportExists: vi.fn() }));

const open = () => proxy(new NextRequest("https://x.test/r/abcdefghijklmnop"));

describe("missing reports", () => {
  beforeEach(() => {
    vi.mocked(reportExists).mockReset();
    vi.spyOn(console, "error").mockImplementation(() => {});
  });

  it("sends a link to a missing report to the 404 page", async () => {
    vi.mocked(reportExists).mockResolvedValue(false);
    expect(getRewrittenUrl(await open())).toBe("https://x.test/missing-report");
    expect(reportExists).toHaveBeenCalledWith("abcdefghijklmnop");
    // This is the error Next.js turns into status 404.
    expect(() => MissingReportPage()).toThrow("NEXT_HTTP_ERROR_FALLBACK;404");
  });

  it("lets a saved report through", async () => {
    vi.mocked(reportExists).mockResolvedValue(true);
    expect(getRewrittenUrl(await open())).toBeNull();
  });

  it("does not call a report missing when the database is down", async () => {
    vi.mocked(reportExists).mockRejectedValue(new Error("database down"));
    expect(getRewrittenUrl(await open())).toBeNull();
  });

  it("runs only for report pages", () => {
    const runs = (url: string) => unstable_doesMiddlewareMatch({ config, url });
    expect(runs("/r/abcdefghijklmnop")).toBe(true);
    for (const url of ["/", "/api/leads", "/r/abcdefghijklmnop/opengraph-image"]) {
      expect(runs(url), url).toBe(false);
    }
  });
});
