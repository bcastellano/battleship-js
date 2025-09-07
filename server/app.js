const express = require('express');
const path = require('path');
const http = require('http');
const { createProxyMiddleware } = require('http-proxy-middleware');

const app = express();
const server = http.createServer(app);

// Serve static files
app.use(express.static(path.join(__dirname, '../public')));

// Proxy WebSocket requests to WebSocket server
app.use('/ws', createProxyMiddleware({
    target: 'ws://localhost:3001',
    ws: true
}));

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
    console.log(`HTTP server running on http://localhost:${PORT}`);
});
