# Testing Documentation

This document provides an overview of the testing setup, patterns, and best practices used in the RxJS HTTP Server project.

## Test Environment

- **Test Runner**: Mocha
- **Assertion Library**: Chai
- **Test Runner**: TSX (TypeScript Execute)
- **HTTP Testing**: supertest
- **Test Directory**: `/test`

## Test Setup

### Dependencies

```json
{
  "devDependencies": {
    "@types/chai": "^4.3.5",
    "@types/mocha": "^10.0.6",
    "@types/node": "^20.5.7",
    "chai": "^4.3.7",
    "mocha": "^10.2.0",
    "supertest": "^6.3.3",
    "tsx": "^3.12.8",
    "typescript": "^5.2.2"
  }
}
```

### Running Tests

Run all tests:
```bash
npm test
```

Run a specific test file:
```bash
node --import tsx node_modules/mocha/bin/mocha test/server.test.ts
```

## Test Patterns

### 1. Test Structure

Tests are organized using Mocha's `describe` and `it` blocks:

```typescript
describe('Component', () => {
  // Setup code here
  
  it('should do something', () => {
    // Test implementation
  });
});
```

### 2. Test Hooks

Use Mocha's hooks for setup and teardown:

```typescript
describe('Component', () => {
  before(() => {
    // Runs once before all tests
  });
  
  after(() => {
    // Runs once after all tests
  });
  
  beforeEach(() => {
    // Runs before each test
  });
  
  afterEach(() => {
    // Runs after each test
  });
});
```

### 3. Async Testing

#### Callback Style

```typescript
it('should complete async operation', (done) => {
  someAsyncOperation().then(() => {
    expect(result).to.be.true;
    done();
  }).catch(done);
});
```

#### Async/Await Style

```typescript
it('should complete async operation', async () => {
  const result = await someAsyncOperation();
  expect(result).to.be.true;
});
```

### 4. Testing HTTP Endpoints

Using `supertest` for HTTP assertions:

```typescript
const request = require('supertest');

describe('GET /test', () => {
  it('should return 200 and expected response', async () => {
    const response = await request(app)
      .get('/test')
      .expect(200);
      
    expect(response.body).to.deep.equal({ message: 'Test successful' });
  });
});
```

### 5. Testing Event Emitters

For testing RxJS observables and event emitters:

```typescript
it('should emit close event', (done) => {
  const subscription = server.closes.subscribe({
    next: () => {
      subscription.unsubscribe();
      done();
    },
    error: done
  });
  
  // Trigger the event
  testServer.close();
});
```

### 6. Resource Cleanup

Always clean up resources to prevent memory leaks:

```typescript
it('should handle client errors', async function() {
  let client = null;
  
  try {
    // Test implementation
  } finally {
    // Cleanup
    if (client) client.destroy();
  }
});
```

## Common Test Patterns

### 1. Testing Error Conditions

```typescript
it('should handle errors', async () => {
  await expect(operationThatThrows())
    .to.eventually.be.rejectedWith(Error);
});
```

### 2. Timeout Handling

```typescript
it('should complete within timeout', function(done) {
  this.timeout(5000); // Set test-specific timeout
  
  const timeout = setTimeout(() => {
    done(new Error('Test timed out'));
  }, 4000);
  
  // Test implementation
  clearTimeout(timeout);
  done();
});
```

### 3. Mocking Dependencies

Use simple object mocks or stubs:

```typescript
const mockDependency = {
  method: () => Promise.resolve('mocked response')
};

// In test
try {
  const result = await codeUnderTest(mockDependency);
  expect(result).to.equal('expected result');
} catch (err) {
  // Handle error
}
```

## Best Practices

1. **Isolation**: Each test should be independent and not rely on state from other tests.
2. **Descriptive Names**: Use descriptive test names that explain what's being tested.
3. **Single Responsibility**: Test one thing per test case.
4. **Cleanup**: Always clean up resources in `afterEach` or `after` hooks.
5. **Assertions**: Make assertions specific and meaningful.
6. **Error Handling**: Always test error conditions and edge cases.
7. **Readability**: Keep tests readable and maintainable.

## Debugging Tests

To debug tests, add `debugger` statements and run:

```bash
node --inspect-brk --import tsx node_modules/mocha/bin/mocha test/server.test.ts
```

Then open Chrome DevTools and click on the Node.js icon to debug.
