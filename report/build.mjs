// Pass/fail grid from artifacts/results/*.jsonl: one row per test, one column per device or browser, sorted by
// Android version. Writes artifacts/report/index.html (cells link to the run's video) and summary.md (CI job summary).
// Usage: node report/build.mjs [artifacts dir]
import fs from 'node:fs';
import path from 'node:path';

const ART = path.resolve(process.argv[2] ?? 'artifacts');
const files = fs.existsSync(path.join(ART, 'results')) ? fs.readdirSync(path.join(ART, 'results')).filter((f) => f.endsWith('.jsonl')) : [];
const rows = files.flatMap((f) => fs.readFileSync(path.join(ART, 'results', f), 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l)));
if (!rows.length) { console.error('no results'); process.exit(1); }

// Last result wins when a test was retried.
const latest = new Map();
for (const r of rows) latest.set(`${r.device}|${r.suite}|${r.test}`, r);
const results = [...latest.values()];

const devices = [...new Map(results.map((r) => [r.device, r])).values()].sort((a, b) =>
  (a.api ?? 1000) - (b.api ?? 1000) || String(a.formFactor).localeCompare(String(b.formFactor)) || a.device.localeCompare(b.device));
const groups = [...new Set(results.map((r) => r.suite))];
const androidName = { 29: '10', 30: '11', 31: '12', 32: '12L', 33: '13', 34: '14', 35: '15' };
const head = (d) => d.api ? `Android ${androidName[d.api] ?? '?'}<br><small>API ${d.api} · ${d.formFactor}</small>` : `${d.browser}<br><small>${d.version || 'desktop'}</small>`;
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

const passed = results.filter((r) => r.passed).length;
const perDevice = devices.map((d) => {
  const mine = results.filter((r) => r.device === d.device);
  return { d, pass: mine.filter((r) => r.passed).length, total: mine.length };
});

let body = '';
for (const g of groups) {
  const tests = [...new Set(results.filter((r) => r.suite === g).map((r) => r.test))];
  if (!tests.length) continue;
  const cols = devices.filter((d) => results.some((r) => r.device === d.device && r.suite === g));
  body += `<h2>${esc(g)}</h2><table><thead><tr><th>Test</th>${cols.map((d) => `<th>${head(d)}</th>`).join('')}</tr></thead><tbody>`;
  for (const t of tests) {
    body += `<tr><td>${esc(t)}</td>`;
    for (const d of cols) {
      const r = latest.get(`${d.device}|${g}|${t}`);
      if (!r) { body += '<td class="na">n/a</td>'; continue; }
      const label = r.passed ? (r.note ? 'known' : 'pass') : 'fail';   // known: passed with a check skipped for a listed issue
      const secs = (r.durationMs / 1000).toFixed(1);
      const link = r.video ? ` <a href="../${esc(r.video)}">video</a>` : '';
      body += `<td class="${label}" title="${esc(r.error ?? r.note ?? '')}">${label} <small>${secs}s</small>${link}</td>`;
    }
    body += '</tr>';
  }
  body += '</tbody></table>';
}

const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Lab results</title><style>
body{font:14px/1.45 system-ui,-apple-system,"Segoe UI",sans-serif;color:#1f2328;margin:32px;background:#f6f8fa}
h1{font-size:22px;margin:0 0 4px}h2{font-size:16px;margin:28px 0 8px}p{color:#59636e;margin:0 0 16px}
table{border-collapse:collapse;background:#fff;border:1px solid #d1d9e0;width:100%}
th,td{border:1px solid #d1d9e0;padding:8px 10px;text-align:left;vertical-align:top}th{background:#f6f8fa;font-weight:600}
td.pass{background:#dafbe1;color:#116329}td.known{background:#fff8c5;color:#7d4e00}td.fail{background:#ffebe9;color:#a40e26}td.na{color:#818b98}
small{color:#59636e}a{color:#0969da}.tiles{display:flex;gap:12px;flex-wrap:wrap;margin:16px 0}
.tile{background:#fff;border:1px solid #d1d9e0;border-radius:6px;padding:10px 14px;min-width:120px}.tile b{font-size:18px;display:block}
</style></head><body><h1>Mobile and cross-browser lab</h1><p>${passed} of ${results.length} passed on ${devices.length} devices and browsers. Generated ${new Date().toISOString().slice(0, 16).replace('T', ' ')} UTC.</p>
<div class="tiles">${perDevice.map(({ d, pass, total }) => `<div class="tile"><small>${d.api ? `Android ${androidName[d.api]} ${d.formFactor}` : d.browser}</small><b style="color:${pass === total ? '#116329' : '#a40e26'}">${pass}/${total}</b></div>`).join('')}</div>
${body}${(() => { const k = results.filter((r) => r.note); return k.length ? `<h2>Known issues</h2><ul>${[...new Map(k.map((r) => [r.device + r.note, r])).values()].map((r) => `<li><b>${esc(r.device)}</b>: ${esc(r.note)}</li>`).join('')}</ul>` : ''; })()}</body></html>`;

fs.mkdirSync(path.join(ART, 'report'), { recursive: true });
fs.writeFileSync(path.join(ART, 'report', 'index.html'), html);

const md = [`### Lab results: ${passed}/${results.length} passed`, '', '| Device | Passed |', '|---|---|',
  ...perDevice.map(({ d, pass, total }) => `| ${d.api ? `Android ${androidName[d.api]} (API ${d.api}) ${d.formFactor}` : `${d.browser} ${d.version}`} | ${pass === total ? 'pass' : 'FAIL'} ${pass}/${total} |`)].join('\n');
fs.writeFileSync(path.join(ART, 'report', 'summary.md'), md + '\n');
console.log(md);
process.exit(passed === results.length ? 0 : 1);
