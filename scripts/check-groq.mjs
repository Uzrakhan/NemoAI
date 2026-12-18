import http from 'node:http';
import { spawn } from 'node:child_process';
import { once } from 'node:events';

if (!process.env.GROQ_API_KEY && !process.env.GROQAI_API_KEY) {
  console.error('Set GROQ_API_KEY in services/api/.env');
  process.exit(1);
}
// The test uses a local auth stub and synthetic financial data.
const auth = http.createServer((req, res) => {
  res.writeHead(req.url === '/auth/v1/user' && req.headers.authorization === 'Bearer test-token' ? 200 : 401);
  res.end('{}');
});
auth.listen(0, '127.0.0.1');
await once(auth, 'listening');
const authPort = auth.address().port;
const probe = http.createServer();
probe.listen(0, '127.0.0.1');
await once(probe, 'listening');
const port = probe.address().port;
await new Promise(resolve => probe.close(resolve));
const child = spawn(process.execPath, ['--import','tsx','services/api/src/index.ts'], {
  env: { ...process.env, PORT: String(port), SUPABASE_URL: 'http://127.0.0.1:' + authPort, SUPABASE_ANON_KEY: 'test-key' },
  stdio: ['ignore','pipe','pipe'],
});
let logs = '';
child.stdout.on('data', d => logs += d);
child.stderr.on('data', d => logs += d);
try {
  let ready = false;
  for (let i=0; i<120; i++) {
    try { const r = await fetch('http://127.0.0.1:' + port + '/health'); if (r.ok) { ready = true; break; } } catch {}
    if (child.exitCode !== null) break;
    await new Promise(resolve => setTimeout(resolve,250));
  }
  if (!ready) throw new Error('API did not start: ' + logs.slice(-500));
  const response = await fetch('http://127.0.0.1:' + port + '/chat', {
    method:'POST', headers:{ 'Content-Type':'application/json', Authorization:'Bearer test-token' },
    body:JSON.stringify({question:'How much is left?',history:[],financial:{income:4000,expenses:2500,balance:1500}}),
    signal:AbortSignal.timeout(35000),
  });
  const body = await response.json();
  if (!response.ok || !body.reply) throw new Error('Chat failed with status ' + response.status);
  console.log('Groq API integration passed with synthetic data and local auth stub.');
} catch (error) { console.error(error.message); process.exitCode = 1; }
finally { child.kill(); auth.close(); }
