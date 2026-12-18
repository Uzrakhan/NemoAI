import http from 'node:http';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import assert from 'node:assert/strict';
import { PDFParse } from 'pdf-parse';
import { makeSamplePdf } from './sample-statement.mjs';
import { extractTransactions } from '../services/api/src/statement.ts';

const pdf = makeSamplePdf();
const parser = new PDFParse({data:pdf});
try {
  const rows = extractTransactions((await parser.getText()).text);
  assert.equal(rows.length,3);
  assert.equal(rows[0].amount,2400);
  assert.equal(rows[1].category,'Groceries');
  assert.equal(rows[2].category,'Subscriptions');
} finally { await parser.destroy(); }

const auth = http.createServer((req,res) => {
  res.writeHead(req.url === '/auth/v1/user' && req.headers.authorization === 'Bearer test-token' ? 200 : 401);
  res.end('{}');
});
auth.listen(0,'127.0.0.1');
await once(auth,'listening');
const probe = http.createServer();
probe.listen(0,'127.0.0.1');
await once(probe,'listening');
const port = probe.address().port;
await new Promise(resolve => probe.close(resolve));
const child = spawn(process.execPath,['--import','tsx','services/api/src/index.ts'], {
  env:{...process.env, PORT:String(port), SUPABASE_URL:'http://127.0.0.1:' + auth.address().port, SUPABASE_ANON_KEY:'test-key'},
  stdio:['ignore','pipe','pipe'],
});
let logs = '';
child.stdout.on('data',d => logs += d);
child.stderr.on('data',d => logs += d);
try {
  let ready = false;
  for (let i=0;i<120;i++) {
    try { if ((await fetch('http://127.0.0.1:' + port + '/health')).ok) { ready=true; break; } } catch {}
    if (child.exitCode !== null) break;
    await new Promise(resolve => setTimeout(resolve,250));
  }
  if (!ready) throw new Error('API failed to start: ' + logs.slice(-500));
  const form = new FormData();
  form.append('file',new Blob([pdf],{type:'application/pdf'}),'fictional.pdf');
  const response = await fetch('http://127.0.0.1:' + port + '/statements', {
    method:'POST', headers:{Authorization:'Bearer test-token'}, body:form,
  });
  assert.equal(response.status,200);
  const body = await response.json();
  assert.equal(body.transactions.length,3);
  assert.ok(body.preview.includes('fictional'));
  const denied = await fetch('http://127.0.0.1:' + port + '/statements',{method:'POST'});
  assert.equal(denied.status,401);
  console.log('PDF parsing, authenticated upload and categorization passed with a local auth stub.');
} finally { child.kill(); auth.close(); }
