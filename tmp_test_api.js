const http = require('http');

function post(path, body, token) {
  return new Promise((resolve, reject) => {
    const d = JSON.stringify(body);
    const h = { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(d) };
    if (token) h['Authorization'] = 'Bearer ' + token;
    const r = http.request({ hostname:'localhost', port:3000, path, method:'POST', headers:h }, res => {
      let data=''; res.on('data',c=>data+=c); res.on('end',()=>{ try{resolve([res.statusCode,JSON.parse(data)])}catch(e){resolve([res.statusCode,data])} });
    });
    r.on('error',reject); r.write(d); r.end();
  });
}

function getReq(path, token) {
  return new Promise((resolve, reject) => {
    const h = {};
    if (token) h['Authorization'] = 'Bearer ' + token;
    const r = http.request({ hostname:'localhost', port:3000, path, method:'GET', headers:h }, res => {
      let data=''; res.on('data',c=>data+=c); res.on('end',()=>{ try{resolve([res.statusCode,JSON.parse(data)])}catch(e){resolve([res.statusCode,data])} });
    });
    r.on('error',reject); r.end();
  });
}

async function test() {
  const login = await post('/api/auth/login', { username:'student', password:'1234' });
  console.log('1. Login:', login[0], login[1].token ? 'token OK' : login[1]);
  if (!login[1].token) return;
  const t = login[1].token;

  const dc = await getReq('/api/match3/daily-check', t);
  console.log('2. Daily-check:', dc[0], JSON.stringify(dc[1]));

  const up = await post('/api/match3/use-play', { usePaid:false }, t);
  console.log('3. Use-play:', up[0], JSON.stringify(up[1]));

  const dc2 = await getReq('/api/match3/daily-check', t);
  console.log('4. Daily-check again:', dc2[0], JSON.stringify(dc2[1]));

  const rec = await post('/api/match3/record', { book:'必修第一册', unit:1, bestTime:45, bestScore:80 }, t);
  console.log('5. Record:', rec[0], JSON.stringify(rec[1]));

  const book = encodeURIComponent('必修第一册');
  const lb = await getReq('/api/match3/leaderboard?book=' + book + '&unit=1', t);
  console.log('6. Leaderboard:', lb[0], JSON.stringify(lb[1]));

  process.exit(0);
}

test().catch(e => { console.error(e); process.exit(1); });
