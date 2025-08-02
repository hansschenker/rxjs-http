# RxJS HTTP Server Examples

This directory contains practical examples demonstrating how to use the RxJS HTTP server with various patterns and techniques.

## Available Examples

### 1. Rate Limiting
Demonstrates how to implement request rate limiting using RxJS operators.

**Features:**
- IP-based rate limiting
- Configurable request limits and time windows
- Automatic cleanup of old entries

**Run it:**
```bash
npm install
npm run start:rate-limiting
```

### 2. Request Timeout Handling
Shows how to implement request timeouts with proper error handling.

**Features:**
- Configurable request timeouts
- Graceful error handling
- Simulated slow processing

**Run it:**
```bash
npm install
npm run start:timeout-handling
```

### 3. Request/Response Transformation
Demonstrates how to transform requests and responses using RxJS operators.

**Features:**
- Request body transformation
- Response enrichment with metadata
- Error handling for malformed JSON

**Run it:**
```bash
npm install
npm run start:transform
```

### 4. WebSocket Upgrade Handling
Shows how to handle WebSocket upgrades and manage WebSocket connections.

**Features:**
- HTTP to WebSocket upgrade handling
- Broadcast messages to all connected clients
- Connection management
- Example WebSocket client code

**Run it:**
```bash
npm install
npm run start:websocket
```

### 5. Error Recovery Patterns
Demonstrates various error handling and recovery techniques.

**Features:**
- Retry with exponential backoff
- Fallback to cached data
- Circuit breaker pattern
- Global error handling

**Run it:**
```bash
npm install
npm run start:error-recovery
```

## Getting Started

1. Install dependencies:
   ```bash
   cd examples
   npm install
   ```

2. Build the parent package (if not already built):
   ```bash
   cd ..
   npm install
   npm run build
   cd examples
   ```

3. Run any example:
   ```bash
   npm run start:example-name
   ```
   (Replace `example-name` with the name of the example you want to run)

## Testing the Examples

You can test the examples using `curl` or any HTTP client:

```bash
# Test rate limiting
for i in {1..10}; do curl http://localhost:3000; echo; done

# Test WebSocket (using wscat)
npm install -g wscat
wscat -c ws://localhost:3000/ws
```

## License

These examples are provided under the MIT License. See the [LICENSE](../LICENSE) file for more information.
