const http = require('http');
let token = '';

function req(method, path, body, auth) {
  return new Promise((resolve, reject) => {
    const d = body ? JSON.stringify(body) : null;
    const opts = {
      hostname: 'localhost', port: 3000, path, method,
      headers: { 'Content-Type': 'application/json' }
    };
    if (auth) opts.headers['Authorization'] = 'Bearer ' + token;
    if (d) opts.headers['Content-Length'] = Buffer.byteLength(d);
    const r = http.request(opts, res => {
      let b = '';
      res.on('data', c => b += c);
      res.on('end', () => {
        try { resolve({ status: res.statusCode, body: JSON.parse(b) }); }
        catch(e) { resolve({ status: res.statusCode, body: b.slice(0, 500) }); }
      });
    });
    r.on('error', reject);
    if (d) r.write(d);
    r.end();
  });
}

async function test() {
  // Login as teacher2
  let r = await req('POST', '/api/auth/login', { username: 'teacher2', password: '1234' });
  token = r.body.token;
  console.log('1. Login:', r.status);

  // Get assignments
  r = await req('GET', '/api/essay/assignments', null, true);
  console.log('2. Assignments:', JSON.stringify(r.body).slice(0,200));

  // Get classes
  r = await req('GET', '/api/classes/my-classes', null, true);
  console.log('3. My classes:', r.status, JSON.stringify(r.body).slice(0,100));

  // Get submissions for assignment 2
  r = await req('GET', '/api/essay/submissions/2', null, true);
  console.log('4. Submissions for #2:', r.status, JSON.stringify(r.body).slice(0,200));

  if (Array.isArray(r.body) && r.body.length > 0) {
    const subId = r.body[0].id;
    r = await req('GET', '/api/essay/feedback/' + subId, null, true);
    console.log('5. Feedback sub #' + subId + ':', r.status, JSON.stringify(r.body).slice(0,200));
  } else {
    console.log('5. No submissions yet.');
  }
}

test().catch(e => console.error(e.message));
