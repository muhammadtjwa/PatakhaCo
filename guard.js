// Runs on GitHub after every change to log.json.
// Fails if any earlier entry was edited or removed, or if the hash chain is broken.
const fs = require('fs'), cp = require('child_process'), crypto = require('crypto');
const before = process.argv[2];
function fail(m) { console.error('GUARD FAILED: ' + m); process.exit(1); }
function payload(e) {
  return JSON.stringify([e.prev, e.id, e.type, e.game ?? null, e.date, e.positions ?? null, e.player ?? null,
    e.score ?? null, e.voidId ?? null, e.reason ?? null, e.addedBy, e.addedAt]);
}
const sha = s => crypto.createHash('sha256').update(s).digest('hex');

const now = JSON.parse(fs.readFileSync('log.json', 'utf8'));
let old = [];
if (before && !/^0+$/.test(before)) {
  try { old = JSON.parse(cp.execSync('git show ' + before + ':log.json', { encoding: 'utf8' })); } catch (e) { old = []; }
}
if (!Array.isArray(now)) fail('log.json is not a list');
if (now.length < old.length) fail('entries were removed');
for (let i = 0; i < old.length; i++) {
  if (JSON.stringify(old[i]) !== JSON.stringify(now[i])) fail('entry #' + (i + 1) + ' was changed');
}
let prev = '0';
now.forEach((e, i) => {
  if (e.prev !== prev || e.hash !== sha(payload(e))) fail('hash chain broken at entry #' + (i + 1));
  prev = e.hash;
});
console.log('OK: ' + now.length + ' entries, chain intact');
