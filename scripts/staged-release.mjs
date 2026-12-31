// No dependencies: Vercel evaluates the Git ignore command before installing packages.
import { createHash } from "node:crypto";
import { writeFileSync } from "node:fs";

const valid = sha => typeof sha === "string" && /^[a-f0-9]{40}$/.test(sha);
const fingerprint = sha => createHash("sha256").update(sha).digest("hex");
const windowMs = 15 * 60_000;

// Only deploy.sh supplies this build variable. No commit, branch or account details in the file.
function writeMarker(sha, now = Date.now()) {
  if (!sha) return;
  if (!valid(sha)) throw new Error("Invalid staged commit");
  writeFileSync("dist/public/staged-release.json", JSON.stringify({ release: fingerprint(sha), built: now }));
}

async function alreadyLive(env, now = Date.now()) {
  const sha = env.VERCEL_GIT_COMMIT_SHA;
  if (env.LIZHENG_STAGED_SHA || env.VERCEL_ENV !== "production" || env.VERCEL_GIT_COMMIT_REF !== "main" ||
      env.VERCEL_GIT_REPO_OWNER !== "sunyuzheng" || env.VERCEL_GIT_REPO_SLUG !== "lizheng-personal-site" || !valid(sha)) return false;
  try {
    const res = await fetch("https://www.lizheng.ai/staged-release.json", {
      cache: "no-store", redirect: "error", signal: AbortSignal.timeout(3000),
    });
    if (res.status !== 200) return false;
    const data = await res.json();
    return data.release === fingerprint(sha) && Number.isSafeInteger(data.built) &&
      data.built <= now && now - data.built < windowMs;
  } catch { return false; }
}

if (process.argv[2] === "write") writeMarker(process.env.LIZHENG_STAGED_SHA);
else if (process.argv[2] === "check" && await alreadyLive(process.env)) {
  console.log("The staged build for this commit is already serving www.lizheng.ai.");
  process.exitCode = 0; // Vercel cancels this duplicate Git build.
} else process.exitCode = 1; // Build on every other path, including a failed verification.
