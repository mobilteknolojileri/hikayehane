import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const root = new URL('../', import.meta.url);

function readText(path) {
  return readFileSync(new URL(path, root), 'utf8');
}

function readJson(path) {
  return JSON.parse(readText(path));
}

function profilesSetting(eas, field) {
  return Object.entries(eas.build ?? {}).filter(([, profile]) => field in profile);
}

test('packageManager pins an exact pnpm version', () => {
  const { packageManager } = readJson('package.json');
  assert.match(packageManager, /^pnpm@\d+\.\d+\.\d+$/);
});

test('every eas.json build profile that sets pnpm matches packageManager', () => {
  const { packageManager } = readJson('package.json');
  const profiles = profilesSetting(readJson('eas.json'), 'pnpm');
  assert.ok(profiles.length > 0, 'no eas.json build profile sets pnpm');
  for (const [name, profile] of profiles) {
    assert.equal(`pnpm@${profile.pnpm}`, packageManager, `build.${name}.pnpm`);
  }
});

test('every eas.json build profile that sets node matches .node-version', () => {
  const nodeVersion = readText('.node-version').trim();
  assert.match(nodeVersion, /^\d+\.\d+\.\d+$/);
  const profiles = profilesSetting(readJson('eas.json'), 'node');
  assert.ok(profiles.length > 0, 'no eas.json build profile sets node');
  for (const [name, profile] of profiles) {
    assert.equal(profile.node, nodeVersion, `build.${name}.node`);
  }
});

test('package.json version matches app.json expo.version', () => {
  const { version } = readJson('package.json');
  const { expo } = readJson('app.json');
  assert.equal(expo.version, version, 'app.json expo.version');
});
