const http = require('http');
const httpProxy = require('http-proxy');
const { parse } = require('url');
const next = require('next');

const PORT = 3001;
const BACKEND = 'http://localhost:3000';

const app = next({ dev: false });
const handle = app.getRequestHandler();
const proxy = httpProxy.createProxyServer({ target: BACKEND, changeOrigin: true });

proxy.on('error', (err, req, res) => {
  console.error('Proxy error:', err.message);
  res.writeHead(502);
  res.end('Backend unavailable');
});

app.prepare().then(() => {
  http.createServer((req, res) => {
    if (req.url.startsWith('/backend')) {
      req.url = req.url.replace('/backend', '') || '/';
      proxy.web(req, res);
    } else {
      handle(req, res, parse(req.url, true));
    }
  }).listen(PORT, '0.0.0.0', () => {
    console.log(`> Ready on http://0.0.0.0:${PORT}`);
  });
});
