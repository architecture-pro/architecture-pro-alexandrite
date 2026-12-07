const http = require('node:http');
const { randomUUID } = require('node:crypto');
const { trace, SpanStatusCode } = require('@opentelemetry/api');
const sdk = require('./tracing.cjs');

const server = http.createServer(async (req, res) => {
	res.setHeader('Content-Type', 'application/json');
	if (req.method !== 'GET' || req.url !== '/') {
		res.writeHead(404).end(JSON.stringify({ error: 'Not found' }));
		return;
	}
	const span = trace.getActiveSpan();
	const orderId = randomUUID();
	span?.setAttribute('order.id', orderId);
	try {
		const calculation = await new Promise((resolve, reject) => {
			const request = http.get(
				process.env.SERVICE_B_URL || 'http://service-b:8080',
				response => {
					let data = '';
					response.setEncoding('utf8');
					response.on('data', chunk => {
						data += chunk;
					});
					response.on('error', reject);
					response.on('end', () => {
						if (response.statusCode !== 200)
							return reject(new Error('Calculation failed'));
						try {
							resolve(JSON.parse(data));
						} catch (error) {
							reject(error);
						}
					});
				},
			);
			request.setTimeout(5000, () =>
				request.destroy(new Error('Calculation timeout')),
			);
			request.on('error', reject);
		});
		res.end(
			JSON.stringify({
				orderId,
				price: calculation.price,
				currency: 'RUB',
				traceId: span?.spanContext().traceId,
			}),
		);
	} catch (error) {
		span?.recordException(error);
		span?.setStatus({ code: SpanStatusCode.ERROR, message: error.message });
		res
			.writeHead(502)
			.end(JSON.stringify({ error: 'Calculation service unavailable' }));
	}
});
server.listen(Number(process.env.PORT || 8080), '0.0.0.0');
process.on('SIGTERM', () =>
	server.close(async () => {
		await sdk.shutdown();
		process.exit(0);
	}),
);
