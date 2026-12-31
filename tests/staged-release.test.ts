import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { afterAll, expect, it } from "vitest";

const cwd = mkdtempSync(join(tmpdir(), "staged-site-"));
afterAll(() => rmSync(cwd, { recursive: true, force: true }));
const script = resolve("scripts/staged-release.mjs");
const sha = "a".repeat(40);
const main = { VERCEL_ENV: "production", VERCEL_GIT_COMMIT_REF: "main", VERCEL_GIT_COMMIT_SHA: sha,
  VERCEL_GIT_REPO_OWNER: "sunyuzheng", VERCEL_GIT_REPO_SLUG: "lizheng-personal-site" };

// Exercise the actual exit codes Vercel sees, with no credentials or network.
function run(mode: string, env: Record<string, string>, body = "", status = 200) {
  const fake = `globalThis.fetch = async (url, options) => {
    if (url !== 'https://www.lizheng.ai/staged-release.json' || options.redirect !== 'error' ||
        options.cache !== 'no-store' || !options.signal || !${status}) throw Error("offline");
    return new Response(${JSON.stringify(body)}, { status: ${status} });
  };`;
  const child = spawnSync(process.execPath, ["--import", "data:text/javascript," + encodeURIComponent(fake), script, mode], { cwd, env });
  expect(child.stderr.toString()).toBe("");
  return child.status;
}

it("skips only a matching CLI release recently promoted to the live site", () => {
  const output = join(cwd, "dist/public");
  const file = join(output, "staged-release.json");
  mkdirSync(output, { recursive: true });
  expect(run("write", main)).toBe(0);
  expect(existsSync(file)).toBe(false);
  expect(run("write", { LIZHENG_STAGED_SHA: sha })).toBe(0);
  const marker = readFileSync(file, "utf8");
  expect(marker).not.toContain(sha);
  expect(run("check", main, marker)).toBe(0);
  for (const delta of [{ VERCEL_GIT_COMMIT_SHA: "b".repeat(40) }, { VERCEL_ENV: "preview" },
    { VERCEL_GIT_COMMIT_REF: "other" }, { LIZHENG_STAGED_SHA: sha }, { VERCEL_GIT_REPO_OWNER: "fork" }]) {
    expect(run("check", { ...main, ...delta }, marker)).toBe(1);
  }
  for (const built of [Date.now() - 16 * 60_000, Date.now() + 60_000]) {
    expect(run("check", main, JSON.stringify({ ...JSON.parse(marker), built }))).toBe(1);
  }
  expect(run("check", {}, marker)).toBe(1);
  for (const status of [0, 302, 404, 500]) expect(run("check", main, marker, status)).toBe(1);
  expect(run("check", main, "<html>")).toBe(1);
});
