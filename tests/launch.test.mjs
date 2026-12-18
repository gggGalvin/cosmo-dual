import assert from 'node:assert/strict';
import { test } from 'node:test';
import { findAntigravityProcess } from '../cosmo-dual.mjs';

const app = '/Users/Test User/Applications/Antigravity.app';
const executable = app + '/Contents/MacOS/Antigravity';
const find = output => findAntigravityProcess(output, [app], 501);

test('finds the current user’s cold launch without mistaking helper processes for the app', () => {
  assert.deepEqual(find([
    `502 91 00:01 ${executable}`,
    `501 92 00:01 ${app}/Contents/Frameworks/Antigravity Helper.app/Contents/MacOS/Antigravity Helper --type=renderer`,
    `501 93 00:02 ${executable} -psn_0_1234`,
  ].join('\n')), { app, pid: 93, age: 2, bare: true });
});

test('leaves explicit arguments and older app launches alone', () => {
  assert.equal(find(`501 93 00:02 ${executable} --remote-debugging-port=0`).bare, false);
  assert.equal(find(`501 93 00:02 ${executable} --user-data-dir=/tmp/example`).bare, false);
  assert.equal(find(`501 93 00:06 ${executable}`).age, 6);
  assert.equal(find(`501 93 01:04 ${executable}`).age, Infinity);
});
