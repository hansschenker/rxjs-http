import { RxHttpServer } from 'rxjs-http';
import { WebSocketServer, WebSocket } from 'ws';
import { filter, map, takeUntil } from 'rxjs/operators';
import { Subject, fromEvent } from 'rxjs';

// Create HTTP server instance
const server = new RxHttpServer();
const PORT = 3000;

// Create WebSocket server by upgrading HTTP connections
const wss = new WebSocketServer({ noServer: true });

// Track connected clients
const clients = new Set<WebSocket>();
const destroy$ = new Subject<void>();

// Handle HTTP upgrade requests
server.upgrades.pipe(
  map(({ request, socket, head }) => {
    // Only allow WebSocket connections to /ws endpoint
    if (request.url === '/ws') {
      wss.handleUpgrade(request, socket, head, (ws) => {
        wss.emit('connection', ws, request);
      });
    } else {
      socket.destroy();
    }
  })
).subscribe();

// Handle new WebSocket connections
const connection$ = fromEvent<[WebSocket]>(wss, 'connection').pipe(
  map(([ws]) => {
    console.log('New WebSocket connection');
    clients.add(ws);
    
    // Handle WebSocket messages
    const message$ = fromEvent<[Buffer]>(ws, 'message').pipe(
      map(([data]) => {
        const message = data.toString();
        console.log('Received:', message);
        return { ws, message };
      })
    );
    
    // Handle client disconnection
    const close$ = fromEvent(ws, 'close').pipe(
      map(() => {
        console.log('Client disconnected');
        clients.delete(ws);
        return { ws };
      })
    );
    
    return { ws, message$, close$ };
  })
);

// Broadcast messages to all connected clients
const broadcastMessage = (message: string) => {
  const data = JSON.stringify({ 
    type: 'broadcast',
    message,
    timestamp: new Date().toISOString(),
    clients: clients.size
  });
  
  clients.forEach(client => {
    if (client.readyState === WebSocket.OPEN) {
      client.send(data);
    }
  });
};

// Handle WebSocket messages
connection$.subscribe(({ ws, message$, close$ }) => {
  // Send welcome message
  ws.send(JSON.stringify({ 
    type: 'welcome',
    message: 'Connected to WebSocket server',
    timestamp: new Date().toISOString()
  }));
  
  // Handle incoming messages
  message$.pipe(
    takeUntil(close$)
  ).subscribe(({ ws, message }) => {
    try {
      const data = JSON.parse(message);
      
      // Echo the message back to the client
      ws.send(JSON.stringify({
        type: 'echo',
        data,
        timestamp: new Date().toISOString()
      }));
      
      // Broadcast to all clients if it's a broadcast message
      if (data.type === 'broadcast' && data.message) {
        broadcastMessage(data.message);
      }
    } catch (e) {
      ws.send(JSON.stringify({
        type: 'error',
        message: 'Invalid JSON message',
        timestamp: new Date().toISOString()
      }));
    }
  });
});

// Handle regular HTTP requests
server.requests.subscribe(({ request, response }) => {
  response.writeHead(200, { 'Content-Type': 'application/json' });
  response.end(JSON.stringify({
    message: 'HTTP server is running',
    websocket: 'Connect to ws://localhost:3000/ws for WebSocket',
    timestamp: new Date().toISOString()
  }));
});

// Start the server
server.listen(PORT, () => {
  console.log(`WebSocket server running on http://localhost:${PORT}`);
  console.log('WebSocket endpoint: ws://localhost:3000/ws');
  console.log('\nTry these commands in your browser console:');
  console.log('1. const ws = new WebSocket("ws://localhost:3000/ws");');
  console.log('2. ws.onmessage = (e) => console.log("Received:", JSON.parse(e.data));');
  console.log('3. ws.send(JSON.stringify({ type: "echo", message: "Hello!" }));');
  console.log('4. ws.send(JSON.stringify({ type: "broadcast", message: "Hello everyone!" }));');
});

// Handle server close
server.closes.subscribe(() => {
  console.log('Shutting down WebSocket server...');
  destroy$.next();
  destroy$.complete();
  wss.close();
  console.log('Server closed');
});

// Handle process termination
process.on('SIGINT', () => {
  console.log('\nShutting down gracefully...');
  server.close();
});
