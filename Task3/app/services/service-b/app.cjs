const http = require('node:http');
const { trace } = require('@opentelemetry/api');
const sdk = require('./tracing.cjs');

const server = http.createServer((req, res) => {
	res.setHeader('Content-Type', 'application/json');
	if (req.method !== 'GET' || req.url !== '/') {
		res.writeHead(404).end(JSON.stringify({ error: 'Not found' }));
		return;
	}
	const price = 1000 + 500;
	trace.getActiveSpan()?.setAttribute('calculation.price', price);
	res.end(JSON.stringify({ price, currency: 'RUB' }));
});
server.listen(Number(process.env.PORT || 8080), '0.0.0.0');
process.on('SIGTERM', () =>
	server.close(async () => {
		await sdk.shutdown();
		process.exit(0);
	}),
);
