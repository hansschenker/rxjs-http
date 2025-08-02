// API Example for RxJS HTTP Server
import { RxHttpServer } from './dist/index.js';
import http from 'http';

// Create a new server instance
const server = new RxHttpServer();

// Set up request handling
server.requests.subscribe(({ request, response }) => {
  console.log(`Received ${request.method} request to ${request.url}`);
  
  // Handle different routes
  if (request.url === '/hello') {
    response.end(JSON.stringify({ message: 'Hello, World!' }));
  } else if (request.url === '/echo') {
    let body = [];
    request
      .on('data', chunk => body.push(chunk))
      .on('end', () => {
        body = Buffer.concat(body).toString();
        response.end(JSON.stringify({ echo: body || 'No data received' }));
      });
  } else {
    response.statusCode = 404;
    response.end(JSON.stringify({ error: 'Not Found' }));
  }
});

// Handle server events
server.closes.subscribe(() => {
  console.log('Server is closing...');
});

// Handle client errors
server.clientErrors.subscribe(({ exception }) => {
  console.error('Client error:', exception);
});

// Handle connections
server.connections.subscribe((socket) => {
  console.log('New client connected');
  socket.on('close', () => console.log('Client disconnected'));
});

// Start the server
const httpServer = server.listen(3000, () => {
  const address = httpServer.address();
  const port = typeof address === 'string' ? address : address?.port;
  const host = typeof address === 'string' ? address : 'localhost';
  
  console.log(`Server listening on http://${host}:${port}`);
  console.log('Try these endpoints:');
  console.log(`  GET http://localhost:${port}/hello`);
  console.log(`  POST http://localhost:${port}/echo`);
  console.log('Press Ctrl+C to stop the server');
});

// Handle process termination
process.on('SIGINT', () => {
  console.log('\nShutting down server...');
  httpServer.close();
  process.exit(0);
});
