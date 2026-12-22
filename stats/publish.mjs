// STATS_TOKEN=... node stats/publish.mjs <dir>. Reads GitHub, then writes every chart and data.json into <dir>, for the
// Charts workflow to publish.
// The README shows those files, so a visit is served by GitHub and never waits on a render. Numbers that aren't
// live draw nothing, and the last good charts stay up.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fetchAccount, summarize } from './data.mjs';
import { PLATES } from './plates.mjs';

const out = process.argv[2] ?? 'charts';
const token = process.env.STATS_TOKEN;
if (!token) throw new Error('STATS_TOKEN is not set');
const raw = await fetchAccount(token);
const vm = { ...summarize(raw), source: 'live' };

// The workflow's built-in token can't see private repos, so its totals come out too low. Publish nothing then.
const known = JSON.parse(readFileSync(new URL('./snapshot.json', import.meta.url))).totals;
if (!raw.repos.some((r) => r.private) || vm.totals.commits < known.commits) {
  throw new Error(`the token sees only part of the account (${vm.totals.commits} commits, snapshot has ${known.commits}), so the last charts stay up. Check the STATS_TOKEN secret`);
}

mkdirSync(out, { recursive: true });
writeFileSync(`${out}/data.json`, JSON.stringify(vm, null, 1));
for (const [name, draw] of Object.entries(PLATES)) {
  for (const theme of ['dark', 'light']) {
    for (const narrow of [false, true]) writeFileSync(`${out}/${name}-${theme}${narrow ? '-m' : ''}.svg`, draw(vm, { theme, narrow }));
  }
}
// The workflow compares this line between runs to tell whether anything changed.
console.log(JSON.stringify(vm.totals));
