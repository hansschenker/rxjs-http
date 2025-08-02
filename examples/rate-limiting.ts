import { RxHttpServer } from 'rxjs-http';
import { filter, map, scan, throttleTime } from 'rxjs/operators';

// Create server instance
const server = new RxHttpServer();

// Rate limiting configuration
const RATE_LIMIT = 5; // Max requests
const WINDOW_MS = 10000; // 10 seconds

// Track IP addresses and their request counts
const requestCounts = new Map<string, number>();

// Handle requests with rate limiting
server.requests.pipe(
  // Extract client IP
  map(({ request, response }) => ({
    ip: request.socket.remoteAddress || 'unknown',
    response,
    timestamp: Date.now()
  })),
  // Group by IP and count requests
  scan((acc, { ip, response, timestamp }) => {
    // Remove old entries
    const now = Date.now();
    for (const [ip, entry] of requestCounts.entries()) {
      if (now - entry.timestamp > WINDOW_MS) {
        requestCounts.delete(ip);
      }
    }

    // Update or initialize count for IP
    const entry = requestCounts.get(ip) || { count: 0, timestamp };
    entry.count++;
    entry.timestamp = timestamp;
    requestCounts.set(ip, entry);

    return { ip, response, count: entry.count, timestamp };
  }, { ip: '', response: null as any, count: 0, timestamp: 0 }),
  // Apply rate limit
  filter(({ ip, response, count }) => {
    if (count > RATE_LIMIT) {
      response.writeHead(429, { 'Content-Type': 'application/json' });
      response.end(JSON.stringify({
        error: 'Too Many Requests',
        message: `Rate limit exceeded: ${RATE_LIMIT} requests per ${WINDOW_MS/1000} seconds`
      }));
      return false;
    }
    return true;
  })
).subscribe(({ response }) => {
  // Handle successful requests (within rate limit)
  response.writeHead(200, { 'Content-Type': 'application/json' });
  response.end(JSON.stringify({ 
    message: 'Request successful',
    remaining: RATE_LIMIT - (requestCounts.get(response.socket.remoteAddress || '')?.count || 0)
  }));
});

// Start the server
const PORT = 3000;
server.listen(PORT, () => {
  console.log(`Rate-limited server running on http://localhost:${PORT}`);
  console.log(`Rate limit: ${RATE_LIMIT} requests per ${WINDOW_MS/1000} seconds per IP`);
  console.log('Try making multiple requests to see rate limiting in action!');
});

// Handle server errors
server.clientErrors.subscribe(({ exception }) => {
  console.error('Client error:', exception);
});

// Handle server close
server.closes.subscribe(() => {
  console.log('Server closed');});
