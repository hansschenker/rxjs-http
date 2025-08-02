import { RxHttpServer } from 'rxjs-http';
import { catchError, retry, retryWhen, delay, tap, switchMap, of, throwError } from 'rxjs/operators';
import { timer, concat, EMPTY } from 'rxjs';

// Create server instance
const server = new RxHttpServer();

// Simulate an unreliable service that might fail
const unreliableService = {
  // Fails 30% of the time
  fetchData: () => {
    const shouldFail = Math.random() < 0.3;
    return new Promise((resolve, reject) => {
      setTimeout(() => {
        if (shouldFail) {
          reject(new Error('Service temporarily unavailable'));
        } else {
          resolve({ data: 'Success!', timestamp: new Date().toISOString() });
        }
      }, 500); // Simulate network delay
    });
  }
};

// Route handlers with different error recovery strategies
const routes = {
  // Simple error handling with custom response
  '/simple-error': ({ response }) => {
    response.writeHead(200, { 'Content-Type': 'application/json' });
    response.end(JSON.stringify({ message: 'This endpoint will throw an error' }));
    
    // This will throw an error
    throw new Error('This is a simulated error');
  },
  
  // Retry with delay
  '/retry': ({ response }) => {
    let attempts = 0;
    const maxRetries = 3;
    
    of(null).pipe(
      switchMap(() => unreliableService.fetchData()),
      retryWhen(errors => errors.pipe(
        tap(() => attempts++),
        switchMap(error => {
          if (attempts > maxRetries) {
            return throwError(() => error);
          }
          console.log(`Attempt ${attempts} failed, retrying...`);
          return timer(1000 * attempts); // Exponential backoff
        })
      )),
      catchError(error => {
        response.statusCode = 503;
        response.end(JSON.stringify({
          error: 'Service Unavailable',
          message: `Failed after ${attempts} attempts: ${error.message}`
        }));
        return EMPTY;
      })
    ).subscribe(data => {
      response.end(JSON.stringify({
        success: true,
        attempts: attempts + 1,
        ...data
      }));
    });
  },
  
  // Fallback to cached data
  '/with-fallback': ({ response }) => {
    const cachedData = { data: 'Cached data', fromCache: true, timestamp: new Date().toISOString() };
    
    of(null).pipe(
      switchMap(() => unreliableService.fetchData()),
      catchError(error => {
        console.log('Using fallback data due to error:', error.message);
        return of(cachedData);
      })
    ).subscribe(data => {
      response.end(JSON.stringify(data));
    });
  },
  
  // Circuit breaker pattern
  '/circuit-breaker': (() => {
    let failures = 0;
    let circuitOpen = false;
    let lastFailureTime = 0;
    const resetTimeout = 10000; // 10 seconds
    
    return ({ response }) => {
      const now = Date.now();
      
      // Check if circuit is open
      if (circuitOpen) {
        if (now - lastFailureTime > resetTimeout) {
          console.log('Circuit reset, trying again...');
          circuitOpen = false;
          failures = 0;
        } else {
          response.statusCode = 503;
          response.end(JSON.stringify({
            error: 'Service Unavailable',
            message: 'Circuit breaker open - too many failures',
            retryAfter: Math.ceil((resetTimeout - (now - lastFailureTime)) / 1000) + 's'
          }));
          return;
        }
      }
      
      // Try the operation
      of(null).pipe(
        switchMap(() => unreliableService.fetchData()),
        catchError(error => {
          failures++;
          lastFailureTime = now;
          
          // Open circuit if too many failures
          if (failures >= 3) {
            circuitOpen = true;
            console.log('Circuit opened due to multiple failures');
          }
          
          response.statusCode = 500;
          response.end(JSON.stringify({
            error: 'Service Error',
            message: error.message,
            failures,
            circuitStatus: circuitOpen ? 'open' : 'closed'
          }));
          
          return EMPTY;
        })
      ).subscribe(data => {
        // On success, reset failure counter
        failures = 0;
        response.end(JSON.stringify({
          ...data,
          failures,
          circuitStatus: 'closed'
        }));
      });
    };
  })()
};

// Handle requests with error recovery
server.requests.subscribe(({ request, response }) => {
  const url = new URL(request.url || '', `http://${request.headers.host}`);
  const routeHandler = routes[url.pathname as keyof typeof routes];
  
  try {
    response.setHeader('Content-Type', 'application/json');
    
    if (routeHandler) {
      routeHandler({ request, response, url });
    } else {
      response.statusCode = 404;
      response.end(JSON.stringify({
        error: 'Not Found',
        message: 'Available endpoints: ' + Object.keys(routes).join(', ')
      }));
    }
  } catch (error) {
    // Global error handler for synchronous errors
    console.error('Unhandled error:', error);
    if (!response.headersSent) {
      response.statusCode = 500;
      response.end(JSON.stringify({
        error: 'Internal Server Error',
        message: error instanceof Error ? error.message : 'Unknown error occurred'
      }));
    }
  }
});

// Start the server
const PORT = 3000;
server.listen(PORT, () => {
  console.log(`Error recovery patterns server running on http://localhost:${PORT}`);
  console.log('\nAvailable endpoints:');
  console.log('  GET /simple-error - Simple error handling');
  console.log('  GET /retry - Retry with backoff');
  console.log('  GET /with-fallback - Fallback to cached data');
  console.log('  GET /circuit-breaker - Circuit breaker pattern');
  console.log('\nTry refreshing each endpoint multiple times to see the different behaviors!');
});

// Handle client errors
server.clientErrors.subscribe(({ exception }) => {
  console.error('Client error:', exception);
});

// Handle server close
server.closes.subscribe(() => {
  console.log('Server closed');
});
