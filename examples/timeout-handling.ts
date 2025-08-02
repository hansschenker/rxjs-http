import { RxHttpServer } from 'rxjs-http';
import { timeout, catchError, of, switchMap, delay } from 'rxjs/operators';
import { throwError, from, timer } from 'rxjs';

// Create server instance
const server = new RxHttpServer();

// Request timeout configuration (in milliseconds)
const REQUEST_TIMEOUT = 3000; // 3 seconds
const RESPONSE_DELAY = 5000; // 5 seconds (simulate slow processing)

// Handle requests with timeout
server.requests.pipe(
  switchMap(({ request, response }) => {
    console.log(`New request: ${request.method} ${request.url}`);
    
    // Simulate slow processing
    return timer(RESPONSE_DELAY).pipe(
      switchMap(() => {
        // This will only execute if the request doesn't time out
        response.writeHead(200, { 'Content-Type': 'application/json' });
        response.end(JSON.stringify({ 
          message: 'Request processed successfully',
          timestamp: new Date().toISOString()
        }));
        return of(null);
      }),
      // Apply timeout
      timeout({
        each: REQUEST_TIMEOUT,
        with: () => {
          // This executes if the request times out
          response.writeHead(504, { 'Content-Type': 'application/json' });
          response.end(JSON.stringify({
            error: 'Gateway Timeout',
            message: `Request timed out after ${REQUEST_TIMEOUT}ms`
          }));
          return throwError(() => new Error('Request timeout'));
        }
      }),
      // Handle any errors
      catchError(err => {
        console.error('Request error:', err.message);
        return of(null);
      })
    );
  })
).subscribe();

// Start the server
const PORT = 3000;
server.listen(PORT, () => {
  console.log(`Timeout handling server running on http://localhost:${PORT}`);
  console.log(`Request timeout set to: ${REQUEST_TIMEOUT}ms`);
  console.log(`Simulated processing delay: ${RESPONSE_DELAY}ms`);
  console.log('Make a request to see the timeout in action!');
});

// Handle client errors
server.clientErrors.subscribe(({ exception }) => {
  console.error('Client error:', exception);
});

// Handle server close
server.closes.subscribe(() => {
  console.log('Server closed');
});
