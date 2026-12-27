import fs from 'node:fs';
import path from 'node:path';

const BASE_URL = (process.env.SMOKE_BASE_URL || 'http://127.0.0.1:3000').replace(/\/+$/, '');
const ROOT = process.cwd();

let passed = 0;
let failed = 0;

function pass(name, detail = '') {
  passed += 1;
  console.log(`PASS  ${name}${detail ? ` — ${detail}` : ''}`);
}

function fail(name, detail = '') {
  failed += 1;
  console.error(`FAIL  ${name}${detail ? ` — ${detail}` : ''}`);
}

async function runStaticChecks() {
  // 1. Ensure no --turbopack in package.json
  const pkgPath = path.join(ROOT, 'package.json');
  const pkgRaw = fs.readFileSync(pkgPath, 'utf8');
  if (pkgRaw.includes('--turbopack') || pkgRaw.includes('turbopack')) {
    fail('package.json (--turbopack check)', 'Found turbopack reference in package.json');
  } else {
    pass('package.json (Windows compatibility)', 'No --turbopack flag');
  }

  // 2. Ensure .env.local is in .gitignore
  const giPath = path.join(ROOT, '.gitignore');
  const giRaw = fs.readFileSync(giPath, 'utf8');
  const lines = giRaw.split(/\r?\n/).map((l) => l.trim());
  if (lines.includes('.env.local')) {
    pass('.gitignore (.env.local check)', '.env.local is ignored');
  } else {
    fail('.gitignore (.env.local check)', '.env.local is missing from .gitignore');
  }
}

async function runApiChecks() {
  // 1. POST /api/short-script
  try {
    const res = await fetch(`${BASE_URL}/api/short-script`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        topic: 'What happens if you fall into a black hole',
        category: 'Space Mysteries',
      }),
    });
    if (res.status !== 200) {
      fail('POST /api/short-script', `Expected HTTP 200, got ${res.status}`);
    } else {
      const json = await res.json();
      const scenesOk =
        Array.isArray(json.scenes) &&
        json.scenes.length === 5 &&
        json.scenes.every(
          (s) =>
            typeof s.visualPrompt === 'string' &&
            s.visualPrompt.trim().length >= 8 &&
            typeof s.imageSearchQuery === 'string' &&
            s.imageSearchQuery.trim().length >= 3
        );
      const hooksOk = Array.isArray(json.hooks) && json.hooks.length === 3;
      if (scenesOk && hooksOk) {
        pass(
          'POST /api/short-script',
          `HTTP 200 | mode=${json.mode} | 5 scenes + visualPrompt + imageSearchQuery | 3 hooks`
        );
      } else {
        fail(
          'POST /api/short-script',
          `scenes=${json.scenes?.length}, scenesOk=${scenesOk}, hooks=${json.hooks?.length}`
        );
      }
    }
  } catch (err) {
    fail('POST /api/short-script', err instanceof Error ? err.message : String(err));
  }

  // 2. GET /api/scene-image (Space)
  try {
    const url = `${BASE_URL}/api/scene-image?prompt=${encodeURIComponent(
      'black hole deep space'
    )}&category=${encodeURIComponent('Space Mysteries')}&style=${encodeURIComponent(
      'Cinematic Realism'
    )}&seed=smoke-suite-1`;
    const res = await fetch(url);
    const buf = Buffer.from(await res.arrayBuffer());
    const ct = (res.headers.get('content-type') || '').split(';')[0].trim();
    const src = res.headers.get('x-image-source') || '';
    const isImage = ct === 'image/jpeg' || ct === 'image/webp' || ct === 'image/png';
    if (res.status === 200 && isImage && buf.length > 8192 && src.length > 0) {
      pass(
        'GET /api/scene-image (Space)',
        `HTTP 200 | ${ct} | ${buf.length} bytes | X-Image-Source=${src}`
      );
    } else {
      fail(
        'GET /api/scene-image (Space)',
        `HTTP ${res.status} | ct=${ct} | bytes=${buf.length} | X-Image-Source=${src}`
      );
    }
  } catch (err) {
    fail('GET /api/scene-image (Space)', err instanceof Error ? err.message : String(err));
  }

  // 2b. GET /api/scene-image (Psychology with imageSearchQuery='open doorway hallway')
  try {
    const url = `${BASE_URL}/api/scene-image?prompt=${encodeURIComponent(
      'open doorway hallway warm cinematic lighting color photo'
    )}&searchQuery=${encodeURIComponent('open doorway hallway')}&category=${encodeURIComponent(
      'Psychology Facts'
    )}&style=${encodeURIComponent('Cinematic Realism')}&seed=smoke-suite-doorway`;
    const res = await fetch(url);
    const buf = Buffer.from(await res.arrayBuffer());
    const ct = (res.headers.get('content-type') || '').split(';')[0].trim();
    const src = res.headers.get('x-image-source') || '';
    const srcLower = src.toLowerCase();
    const isImage = ct === 'image/jpeg' || ct === 'image/webp' || ct === 'image/png';
    const isBrokenOrBw =
      !src ||
      srcLower.includes('broken') ||
      srcLower.includes('gradient') ||
      srcLower.includes('placeholder') ||
      srcLower.includes('grayscale') ||
      srcLower.includes('bw');
    if (res.status === 200 && isImage && buf.length > 8192 && !isBrokenOrBw) {
      pass(
        'GET /api/scene-image (Psychology doorway)',
        `HTTP 200 | ${ct} | ${buf.length} bytes | X-Image-Source=${src}`
      );
    } else {
      fail(
        'GET /api/scene-image (Psychology doorway)',
        `HTTP ${res.status} | ct=${ct} | bytes=${buf.length} | X-Image-Source=${src}`
      );
    }
  } catch (err) {
    fail(
      'GET /api/scene-image (Psychology doorway)',
      err instanceof Error ? err.message : String(err)
    );
  }

  // 3. GET /api/scene-image-options
  try {
    const url = `${BASE_URL}/api/scene-image-options?prompt=${encodeURIComponent(
      'human brain psychology'
    )}&category=${encodeURIComponent('Psychology Facts')}&style=${encodeURIComponent(
      'Cinematic Realism'
    )}&seed=smoke-suite-opts`;
    const res = await fetch(url);
    if (res.status !== 200) {
      fail('GET /api/scene-image-options', `Expected HTTP 200, got ${res.status}`);
    } else {
      const json = await res.json();
      const opts = Array.isArray(json.options) ? json.options : [];
      const validOpts =
        opts.length >= 3 &&
        opts.length <= 4 &&
        opts.every(
          (o) =>
            typeof o.url === 'string' &&
            o.url.startsWith('/api/scene-image') &&
            typeof o.source === 'string' &&
            o.source.length > 0
        );
      if (validOpts) {
        const sources = opts.map((o) => o.source).join(', ');
        pass(
          'GET /api/scene-image-options',
          `HTTP 200 | ${opts.length} candidates | sources=[${sources}]`
        );
      } else {
        fail('GET /api/scene-image-options', `Invalid options payload: len=${opts.length}`);
      }
    }
  } catch (err) {
    fail('GET /api/scene-image-options', err instanceof Error ? err.message : String(err));
  }

  // 4. POST /api/tts
  try {
    const res = await fetch(`${BASE_URL}/api/tts`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        text: 'Stop scrolling. This smoke test verifies real English audio narration.',
        voice: 'deep',
      }),
    });
    const buf = Buffer.from(await res.arrayBuffer());
    const ct = (res.headers.get('content-type') || '').split(';')[0].trim();
    if (res.status === 200 && ct.includes('audio') && buf.length > 5120) {
      pass('POST /api/tts', `HTTP 200 | ${ct} | ${buf.length} bytes`);
    } else {
      fail('POST /api/tts', `HTTP ${res.status} | ct=${ct} | bytes=${buf.length}`);
    }
  } catch (err) {
    fail('POST /api/tts', err instanceof Error ? err.message : String(err));
  }
}

async function main() {
  console.log(`\n=== Agent City Global E2E Smoke Test (${BASE_URL}) ===\n`);
  await runStaticChecks();
  await runApiChecks();
  console.log(`\n=== Summary: ${passed} passed, ${failed} failed ===\n`);
  process.exit(failed === 0 ? 0 : 1);
}

main();
