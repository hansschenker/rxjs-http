import { RxHttpServer } from 'rxjs-http';
import { map, switchMap, from, of } from 'rxjs';
import { IncomingMessage, ServerResponse } from 'http';

// Create server instance
const server = new RxHttpServer();

// Middleware to parse JSON body
const parseJsonBody = (req: IncomingMessage) => {
  return new Promise((resolve, reject) => {
    let body = '';
    req.on('data', chunk => body += chunk.toString());
    req.on('end', () => {
      try {
        resolve(body ? JSON.parse(body) : {});
      } catch (e) {
        reject(new Error('Invalid JSON'));
      }
    });
  });
};

// Request transformation: Convert JSON body to uppercase
const transformRequest = (req: IncomingMessage, res: ServerResponse) => {
  return from(parseJsonBody(req)).pipe(
    map((body: any) => {
      if (typeof body === 'object' && body !== null) {
        return Object.entries(body).reduce((acc, [key, value]) => ({
          ...acc,
          [key]: typeof value === 'string' ? value.toUpperCase() : value
        }), {});
      }
      return body;
    }),
    catchError(() => {
      res.writeHead(400, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: 'Invalid JSON' }));
      return of(null);
    })
  );
};

// Response transformation: Add metadata to response
const transformResponse = (data: any) => ({
  data,
  metadata: {
    timestamp: new Date().toISOString(),
    version: '1.0.0'
  }
});

// Handle requests with transformation pipeline
server.requests.pipe(
  switchMap(({ request, response }) => {
    // Set default headers
    response.setHeader('Content-Type', 'application/json');
    
    // Skip non-POST requests
    if (request.method !== 'POST') {
      response.statusCode = 405; // Method Not Allowed
      response.end(JSON.stringify({ error: 'Only POST method is allowed' }));
      return of(null);
    }

    // Process the request
    return transformRequest(request, response).pipe(
      switchMap(transformedBody => {
        if (transformedBody === null) return of(null); // Error already handled
        
        // Process the transformed request
        console.log('Transformed request body:', transformedBody);
        
        // Create response data (echo back the transformed input)
        const responseData = {
          originalUrl: request.url,
          method: request.method,
          transformedBody
        };
        
        // Transform the response
        const transformedResponse = transformResponse(responseData);
        
        // Send the response
        response.end(JSON.stringify(transformedResponse, null, 2));
        return of(null);
      })
    );
  })
).subscribe();

// Start the server
const PORT = 3000;
server.listen(PORT, () => {
  console.log(`Request/Response transformation server running on http://localhost:${PORT}`);
  console.log('Try sending a POST request with a JSON body to see the transformations!');
  console.log('Example using curl:');
  console.log('curl -X POST http://localhost:3000/transform \\');
  console.log('  -H "Content-Type: application/json" \\');
  console.log('  -d \'{"message": "hello world", "count": 42}\'');
});

// Handle client errors
server.clientErrors.subscribe(({ exception }) => {
  console.error('Client error:', exception);
});

// Handle server close
server.closes.subscribe(() => {
  console.log('Server closed');
});
