import assert from 'node:assert/strict';
import {test} from 'node:test';
import {createHash} from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {review, stage} from './stage-ask-course.mjs';

test('stage only a reviewed immutable private release, verify and resume without overwriting objects', async () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'ask-synthetic-'));
  const body = Buffer.from('synthetic');
  const revision = createHash('sha256').update(body).digest('hex');
  const dir = path.join(root, revision);
  try {
    fs.mkdirSync(dir);
    fs.writeFileSync(path.join(dir, '0.bin'), body);
    fs.writeFileSync(path.join(dir, 'manifest.json'), JSON.stringify({version:1, bytes:body.length, revision, parts:[revision]}));
    const r = review(dir, 'synthetic');
    const files = new Map();
    const sdk = {
      get: async (key, options) => {
        assert.equal(options.access, 'private');
        assert.equal(options.headers['accept-encoding'], 'identity');
        const bytes = files.get(key);
        return bytes ? {statusCode:200, blob:{size:bytes.length}, stream:new Response(bytes).body} : null;
      },
      put: async (key, bytes, opts) => {
        assert.equal(opts.access, 'private');
        assert.equal(opts.allowOverwrite, false);
        assert.ok(!files.has(key));
        files.set(key, bytes);
      },
    };
    const token = ['vercel', 'blob', 'rw', 'synthetic', 'fake'].join('_');
    await assert.rejects(stage(r, 'wrong', token, sdk));
    await assert.rejects(stage(r, r.approval, 'wrong-store', sdk));
    assert.equal(files.size, 0);
    await stage(r, r.approval, token, sdk);
    await stage(r, r.approval, token, sdk);
    assert.deepEqual([...files.keys()], ['0.bin','manifest.json'].map(k => 'courses/' + revision + '/' + k));
    files.set([...files.keys()][0], Buffer.from('corrupted'));
    await assert.rejects(stage(r, r.approval, token, sdk));
    fs.writeFileSync(path.join(dir, '0.bin'), 'corrupt');
    assert.throws(() => review(dir, 'synthetic'));
  } finally { fs.rmSync(root, {recursive:true, force:true}); }
});
