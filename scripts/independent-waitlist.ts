/** Run locally with the owner's Redis and ASK_AUTH_SECRET environment, never via an HTTP route. */
import { open, realpath, unlink } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  countEntries,
  manageEntry,
  readEntries,
} from "../shared/independent-storage.js";

const usage = `pnpm exec tsx scripts/independent-waitlist.ts
  count
  check-test independent-test-<32 lowercase hex>@example.com
  remove-test independent-test-<32 lowercase hex>@example.com --confirm
  export /absolute/private/path.json
  suppress --confirmed-request  (one verified requester email on stdin)
Preserve the original ASK_AUTH_SECRET for decryption and suppression matching.`;

export async function exportEntries(file: string) {
  if (!path.isAbsolute(file) || !file.endsWith(".json"))
    throw new Error("invalid path");
  const root = await realpath(path.join(import.meta.dirname, ".."));
  const target = path.join(
    await realpath(path.dirname(file)),
    path.basename(file)
  );
  if (!path.relative(root, target).startsWith(".." + path.sep))
    throw new Error("inside repository");
  const entries = await readEntries();
  const handle = await open(target, "wx", 0o600);
  try {
    await handle.writeFile(JSON.stringify(entries, null, 2) + "\n");
  } catch (error) {
    await unlink(target);
    throw error;
  } finally {
    await handle.close();
  }
  return entries.length;
}

async function main(args: string[]) {
  const [command, arg, flag] = args;
  if (command === "count" && args.length === 1)
    return { count: await countEntries() };
  if (command === "export" && args.length === 2)
    return { exported: await exportEntries(arg) };
  if (
    (command === "check-test" && args.length === 2) ||
    (command === "remove-test" && args.length === 3 && flag === "--confirm")
  ) {
    await manageEntry(command, arg);
    return { ok: true };
  }
  if (
    command === "suppress" &&
    args.length === 2 &&
    arg === "--confirmed-request"
  ) {
    let address = "";
    for await (const bytes of process.stdin) {
      address += bytes;
      if (address.length > 512) throw new Error("invalid input");
    }
    await manageEntry("suppress", address.trim());
    return { suppressed: 1 };
  }
  console.error(usage);
  if (command !== "--help") process.exitCode = 1;
}

if (
  process.argv[1] &&
  fileURLToPath(import.meta.url) === path.resolve(process.argv[1])
) {
  main(process.argv.slice(2))
    .then(summary => {
      if (summary) console.log(JSON.stringify(summary));
    })
    .catch(() => {
      console.error(
        "Waitlist operation failed. Check configuration, exact target and file permissions."
      );
      process.exitCode = 1;
    });
}
