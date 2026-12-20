// Stage one immutable release. No network by default. Does not change the live revision.
import {createHash} from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {get, put} from '@vercel/blob';

const hash = data => createHash('sha256').update(data).digest('hex');
const size = 2 * 1024 * 1024;
function check(value) { if (!value) throw new Error('invalid course release'); }

export function review(dir, store) {
  check(typeof store === 'string' && /^[a-zA-Z0-9]{6,64}$/.test(store));
  const root = fs.realpathSync(dir);
  for (let p = root; ; p = path.dirname(p)) {
    check(!fs.existsSync(path.join(p, '.git')));
    if (p === path.dirname(p)) break;
  }
  function read(name, limit) {
    const src = path.join(root, name);
    const st = fs.lstatSync(src);
    check(st.isFile() && st.size <= limit && st.size > 0);
    return fs.readFileSync(src);
  }
  const raw = read('manifest.json', 4096);
  const m = JSON.parse(raw);
  check(Object.keys(m).sort().join() === 'bytes,parts,revision,version' && m.version === 1 &&
    m.revision === path.basename(root) && /^[0-9a-f]{64}$/.test(m.revision) &&
    Number.isSafeInteger(m.bytes) && m.bytes > 0 && m.bytes <= 16 * size &&
    Array.isArray(m.parts) && m.parts.length === Math.ceil(m.bytes / size));
  const objects = m.parts.map((digest, i) => {
    const data = read(i + '.bin', size);
    check(hash(data) === digest && data.length === Math.min(size, m.bytes - i * size));
    return {name: i + '.bin', data};
  });
  check(hash(Buffer.concat(objects.map(o => o.data))) === m.revision);
  objects.push({name: 'manifest.json', data: raw});
  const payload = {destination: store, access: 'private', prefix: 'courses/' + m.revision + '/',
    bytes: m.bytes, hashes: objects.map(o => hash(o.data))};
  return {payload, approval: hash(JSON.stringify(payload)), objects};
}

export async function stage(release, approval, token, sdk = {get, put}) {
  check(approval === release.approval && hash(JSON.stringify(release.payload)) === approval);
  const {destination, prefix, hashes, access} = release.payload;
  check(access === 'private' && token?.startsWith('vercel_blob_rw_' + destination + '_'));
  for (const [i, obj] of release.objects.entries()) {
    const key = prefix + obj.name;
    check(hash(obj.data) === hashes[i]);
    // A compressed response can omit Content-Length. Verify the bytes as stored.
    const options = {access, token, useCache: false, headers: {'accept-encoding': 'identity'}};
    let result = await sdk.get(key, options);
    if (!result) {
      await sdk.put(key, obj.data, {access, token, addRandomSuffix: false, allowOverwrite: false,
        contentType: obj.name === 'manifest.json' ? 'application/json' : 'application/octet-stream'});
      result = await sdk.get(key, options);
    }
    check(result?.statusCode === 200 && result.stream && result.blob?.size === obj.data.length);
    check(hash(Buffer.from(await new Response(result.stream).arrayBuffer())) === hashes[i]);
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  try {
    const [dir, store, flag, approval] = process.argv.slice(2);
    const release = review(dir, store);
    check(!flag || flag === '--approved-sha');
    console.log(JSON.stringify({dryRun: !flag, payload: release.payload, approval: release.approval}));
    if (flag) {
      await stage(release, approval, process.env.ASK_COURSE_READ_WRITE_TOKEN ?? process.env.ASK_COURSE_BLOB_TOKEN);
      console.log('Verified private release. Live revision unchanged.');
    }
  } catch {
    console.error('Stopped. Verify the release directory, dedicated private store ID, approval and credentials.');
    process.exitCode = 1;
  }
}
