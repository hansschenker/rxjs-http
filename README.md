# RxJS HTTP Server

> 🚀 A modern, type-safe RxJS-based HTTP server wrapper that provides a reactive interface to Node.js HTTP server events.
> 
> Created with ❤️ using [Windsurf](https://windsurf.dev) - The AI-powered development environment

## ✨ Features

- 🚀 **Reactive by Design** - Built with RxJS 7+ for a truly reactive programming experience
- 🔥 **Full Type Safety** - Written in TypeScript with strict type checking
- ⚡ **Lightweight** - Zero dependencies (except RxJS)
- 🔄 **Event Streams** - All HTTP events exposed as RxJS Observables
- 🛠 **Fully Tested** - Comprehensive test suite with Mocha, Chai, and SuperTest
- 📦 **ESM & CommonJS** - Supports both ES Modules and CommonJS
- 🛡 **Error Handling** - Built-in error handling with observable streams

## 📦 Installation

```bash
# Using npm
npm install rxjs-http rxjs

# Using yarn
yarn add rxjs-http rxjs

# Using pnpm
pnpm add rxjs-http rxjs
```

> **Note**: RxJS is a peer dependency and must be installed separately.

## 🚀 Quick Start

### Basic HTTP Server

```typescript
import { RxHttpServer } from 'rxjs-http';

// Create a new server instance
const server = new RxHttpServer();

// Handle HTTP requests
server.requests.subscribe(({ request, response }) => {
  console.log(`[${new Date().toISOString()}] ${request.method} ${request.url}`);
  
  // Handle different routes
  if (request.url === '/hello') {
    response.end(JSON.stringify({ message: 'Hello, World!' }));
  } else {
    response.statusCode = 404;
    response.end(JSON.stringify({ error: 'Not Found' }));
  }
});

// Start the server
server.listen(3000, () => {
  console.log('Server running at http://localhost:3000');
});
```

## 📚 API Reference

### `RxHttpServer` Class

The main class that wraps Node's HTTP server with RxJS observables.

#### Constructor

```typescript
const server = new RxHttpServer();
```

#### Properties

| Property | Type | Description |
|----------|------|-------------|
| `requests` | `Observable<RequestResponsePair>` | Stream of incoming HTTP requests |
| `closes` | `Observable<void>` | Emits when the server is closed |
| `checkContinues` | `Observable<RequestResponsePair>` | Emits for HTTP CONNECT requests |
| `connects` | `Observable<ConnectParams>` | Emits for TCP connection events |
| `upgrades` | `Observable<ConnectParams>` | Emits for HTTP upgrade events |
| `clientErrors` | `Observable<ClientErrorParams>` | Emits for client connection errors |
| `connections` | `Observable<Socket>` | Emits for new TCP connections |
| `timeouts` | `Observable<void>` | Emits when a socket times out |

#### Methods

##### `listen(port: number, hostname?: string, backlog?: number, callback?: () => void): HttpServer`

Starts the HTTP server.

```typescript
server.listen(3000, '0.0.0.0', 511, () => {
  console.log('Server started on port 3000');
});
```

## 🔄 Event Handling

### Handling Requests

```typescript
// Simple request logger
server.requests.subscribe(({ request, response }) => {
  console.log(`${request.method} ${request.url}`);
  response.end('OK');
});

// Handle specific routes
server.requests.subscribe(({ request, response }) => {
  if (request.method === 'GET' && request.url === '/api/data') {
    response.end(JSON.stringify({ data: 'Some data' }));
  }
});
```

### Error Handling

```typescript
// Handle client errors (malformed requests, etc.)
server.clientErrors.subscribe(({ exception, socket }) => {
  console.error('Client error:', exception);
  socket.end('HTTP/1.1 400 Bad Request\r\n\r\n');
});

// Handle server errors
server.errors.subscribe((error) => {
  console.error('Server error:', error);
});
```

### WebSocket Upgrades

```typescript
import { WebSocketServer } from 'ws';

const wss = new WebSocketServer({ noServer: true });

server.upgrades.subscribe(({ request, socket, head }) => {
  if (request.url === '/ws') {
    wss.handleUpgrade(request, socket, head, (ws) => {
      wss.emit('connection', ws, request);
    });
  } else {
    socket.destroy();
  }
});
```

## 🧪 Testing

Check out the [TESTING.md](./TESTING.md) file for detailed information about running tests and test coverage.

## 🤝 Contributing

Contributions are welcome! Please read our [Contributing Guide](CONTRIBUTING.md) for details on our code of conduct and the process for submitting pull requests.

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🙏 Acknowledgments

- Built with ❤️ using [Windsurf](https://windsurf.dev)
- Inspired by the simplicity of Express and the power of RxJS
- Thanks to all contributors who have helped shape this project

---

<p align="center">
  Made with ❤️ by <a href="https://github.com/yourusername">Your Name</a>
  <br>
  <a href="https://github.com/yourusername/rxjs-http">GitHub</a> | 
  <a href="https://npmjs.com/package/rxjs-http">npm</a> | 
  <a href="https://yourwebsite.com">Website</a>
</p>

server.requests.subscribe(({ request, response }: { 
  request: IncomingMessage; 
  response: ServerResponse 
}) => {
  response.end('Type-safe response!');
});

server.listen(3000);
```

## Available Observables

- `server.requests: Observable<{request: IncomingMessage, response: ServerResponse}>` - Standard HTTP requests
- `server.closes: Observable<boolean>` - Server close events
- `server.checkContinues: Observable<{request: IncomingMessage, response: ServerResponse}>` - HTTP 100 Continue events
- `server.connects: Observable<{request: IncomingMessage, socket: Socket, head: Buffer}>` - HTTP CONNECT method events
- `server.upgrades: Observable<{request: IncomingMessage, socket: Socket, head: Buffer}>` - HTTP upgrade events (e.g., WebSockets)
- `server.clientErrors: Observable<{exception: Error, socket: Socket}>` - Client-side error events

## API Example

Check out the [API example](src/api-example.ts) for a complete REST API implementation with:

- User management (`/users`)
- Todo list management (`/todos`)
- CORS support
- JSON body parsing
- Error handling
- Route parameters
- Query parameters

## Development

### Prerequisites

- Node.js 14+
- npm or yarn

### Installation

```bash
git clone https://github.com/your-username/rxjs-http.git
cd rxjs-http
npm install
```

### Building

```bash
# Build the project
npm run build

# Watch for changes
npm run build:watch
```

### Running the Example API

```bash
# Start the example API server
npm start

# Or in development mode with auto-reload
npm run start:dev
```

### Testing

```bash
# Run tests once
npm test

# Run tests in watch mode
npm run test:watch
```

## TypeScript Support

This library includes TypeScript type definitions. No need to install additional `@types` packages.

## License

MIT
