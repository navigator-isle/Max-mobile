import http from 'node:http';
const log = [];
http.createServer(async (req, res) => {
  const chunks = []; for await (const c of req) chunks.push(c);
  const body = Buffer.concat(chunks);
  if (req.url === '/log') { res.end(JSON.stringify(log)); return; }
  if (req.url.startsWith('/page')) { res.setHeader('content-type', 'text/html'); res.end(`<html><body><p>The Convention was adopted on 23&nbsp;February <b>2006</b> and entered into force on 20 August 2013 with 30 ratifications, 33% tonnage and 5 Titles.</p></body></html>`); return; }
  if (req.url.startsWith('/v21.0/')) {
    log.push({ url: req.url, method: req.method, len: body.length, head: body.toString('latin1', 0, 0), fields: [...body.toString('latin1').matchAll(/name="([^"]+)"\r\n\r\n([^\r]*)/g)].map((m) => [m[1], m[2].slice(0, 80)]) });
    res.setHeader('content-type', 'application/json');
    if (req.url.includes('/photos')) res.end('{"id":"111"}'); else if (req.url.includes('/feed')) res.end('{"id":"868186559708635_222"}'); else res.end('{"id":"868186559708635"}');
    return;
  }
  res.statusCode = 404; res.end('no');
}).listen(8799);
