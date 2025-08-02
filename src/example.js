import RxHttpServer from './index.js';

// Create a new instance of our RxJS HTTP server
const server = new RxHttpServer();

// Subscribe to requests
server.requests.subscribe(({ request, response }) => {
  console.log('Request received:', request.method, request.url);
  
  response.writeHead(200, { 'Content-Type': 'text/plain' });
  response.end('Hello from RxJS HTTP Server!');});

// Handle server close events
server.closes.subscribe(() => {
  console.log('Server closed');
});

// Start the server
const PORT = 3000;
server.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}/`);
  console.log('Try making a request to see it in action!');
});
