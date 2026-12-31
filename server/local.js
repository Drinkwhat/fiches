// Solo per lo sviluppo: espone l'handler Lambda su HTTP, con i tavoli in memoria.
const http = require('node:http');
const os = require('node:os');
const { handler } = require('./index');

const PORT = process.env.PORT || 3001;

http.createServer(async (req, res) => {
  let body = '';
  for await (const chunk of req) body += chunk;
  const out = await handler({
    rawPath: new URL(req.url, 'http://localhost').pathname,
    headers: req.headers, body, isBase64Encoded: false,
    requestContext: { http: { method: req.method } },
  });
  res.writeHead(out.statusCode, out.headers).end(out.body);
}).listen(PORT, () => {
  console.log(`Su questo computer:  http://localhost:${PORT}`);
  const lan = Object.values(os.networkInterfaces()).flat().filter((n) => n.family === 'IPv4' && !n.internal);
  for (const n of lan) console.log(`Dai telefoni:        http://${n.address}:${PORT}`);
});
