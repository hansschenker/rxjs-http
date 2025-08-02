import RxHttpServer from './index.js';

// Sample data
const users = [
  { id: 1, name: 'John Doe', email: 'john@example.com' },
  { id: 2, name: 'Jane Smith', email: 'jane@example.com' },
];

const todos = [
  { id: 1, userId: 1, title: 'Learn RxJS', completed: false },
  { id: 2, userId: 1, title: 'Build API', completed: true },
  { id: 3, userId: 2, title: 'Write tests', completed: false },
];

// Helper function to parse JSON body
const parseJsonBody = (req) => new Promise((resolve, reject) => {
  let body = '';
  req.on('data', chunk => body += chunk.toString());
  req.on('end', () => {
    try {
      resolve(body ? JSON.parse(body) : {});
    } catch (e) {
      reject(new Error('Invalid JSON'));
    }
  });
  req.on('error', reject);
});

// Create server instance
const server = new RxHttpServer();

// Middleware for CORS and JSON content type
const withCorsAndJson = (handler) => async ({ request, response }) => {
  // Set CORS headers
  response.setHeader('Access-Control-Allow-Origin', '*');
  response.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  response.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  
  // Handle preflight
  if (request.method === 'OPTIONS') {
    response.writeHead(204);
    response.end();
    return;
  }

  // Set JSON content type
  response.setHeader('Content-Type', 'application/json');
  
  // Parse JSON body for POST/PUT requests
  if (['POST', 'PUT'].includes(request.method)) {
    try {
      request.body = await parseJsonBody(request);
    } catch (error) {
      response.statusCode = 400;
      response.end(JSON.stringify({ error: 'Invalid JSON' }));
      return;
    }
  }

  // Call the actual handler
  return handler({ request, response });
};

// API Routes
const router = {
  // Users endpoints
  '/users': {
    'GET': ({ response }) => {
      response.end(JSON.stringify(users));
    },
    'POST': async ({ request, response }) => {
      const newUser = { id: users.length + 1, ...request.body };
      users.push(newUser);
      response.statusCode = 201;
      response.end(JSON.stringify(newUser));
    }
  },
  
  // Single user endpoint
  '/users/(\\d+)': {
    'GET': ({ request, response, params }) => {
      const userId = parseInt(params[0], 10);
      const user = users.find(u => u.id === userId);
      if (!user) {
        response.statusCode = 404;
        response.end(JSON.stringify({ error: 'User not found' }));
        return;
      }
      response.end(JSON.stringify(user));
    }
  },
  
  // Todos endpoints
  '/todos': {
    'GET': ({ request, response }) => {
      const userId = request.url.searchParams.get('userId');
      const result = userId 
        ? todos.filter(t => t.userId === parseInt(userId, 10))
        : todos;
      response.end(JSON.stringify(result));
    },
    'POST': async ({ request, response }) => {
      const newTodo = { 
        id: todos.length + 1, 
        completed: false,
        ...request.body 
      };
      todos.push(newTodo);
      response.statusCode = 201;
      response.end(JSON.stringify(newTodo));
    }
  },
  
  // Single todo endpoint
  '/todos/(\\d+)': {
    'GET': ({ response, params }) => {
      const todoId = parseInt(params[0], 10);
      const todo = todos.find(t => t.id === todoId);
      if (!todo) {
        response.statusCode = 404;
        response.end(JSON.stringify({ error: 'Todo not found' }));
        return;
      }
      response.end(JSON.stringify(todo));
    },
    'PUT': async ({ request, response, params }) => {
      const todoId = parseInt(params[0], 10);
      const todoIndex = todos.findIndex(t => t.id === todoId);
      if (todoIndex === -1) {
        response.statusCode = 404;
        response.end(JSON.stringify({ error: 'Todo not found' }));
        return;
      }
      todos[todoIndex] = { ...todos[todoIndex], ...request.body };
      response.end(JSON.stringify(todos[todoIndex]));
    },
    'DELETE': ({ response, params }) => {
      const todoId = parseInt(params[0], 10);
      const todoIndex = todos.findIndex(t => t.id === todoId);
      if (todoIndex === -1) {
        response.statusCode = 404;
        response.end(JSON.stringify({ error: 'Todo not found' }));
        return;
      }
      todos.splice(todoIndex, 1);
      response.statusCode = 204;
      response.end();
    }
  }
};

// Request handling
server.requests.subscribe(
  withCorsAndJson(async ({ request, response }) => {
    try {
      // Parse URL
      const url = new URL(request.url, `http://${request.headers.host}`);
      
      // Find matching route
      const route = Object.entries(router).find(([path]) => {
        const regex = new RegExp(`^${path.replace(/\//g, '\\/')}$`);
        return regex.test(url.pathname);
      });
      
      if (!route) {
        response.statusCode = 404;
        response.end(JSON.stringify({ error: 'Not Found' }));
        return;
      }
      
      const [path, methods] = route;
      const handler = methods[request.method];
      
      if (!handler) {
        response.statusCode = 405;
        response.end(JSON.stringify({ error: 'Method Not Allowed' }));
        return;
      }
      
      // Extract URL parameters
      const regex = new RegExp(`^${path.replace(/\//g, '\\/')}$`);
      const params = regex.exec(url.pathname)?.slice(1) || [];
      
      // Add URL to request
      request.urlObj = url;
      
      // Call the handler
      await handler({ request, response, params });
      
    } catch (error) {
      console.error('Error handling request:', error);
      if (!response.headersSent) {
        response.statusCode = 500;
        response.end(JSON.stringify({ error: 'Internal Server Error' }));
      }
    }
  })
);

// Error handling
server.clientErrors.subscribe(({ exception, socket }) => {
  console.error('Client error:', exception);
  socket.end('HTTP/1.1 400 Bad Request\r\n\r\n');
});

// Start the server
const PORT = 3000;
server.listen(PORT, () => {
  console.log(`API Server running at http://localhost:${PORT}`);
  console.log('\nAvailable endpoints:');
  console.log('  GET    /users');
  console.log('  POST   /users');
  console.log('  GET    /users/:id');
  console.log('  GET    /todos');
  console.log('  POST   /todos');
  console.log('  GET    /todos/:id');
  console.log('  PUT    /todos/:id');
  console.log('  DELETE /todos/:id');
  console.log('\nTry making requests to these endpoints!');
});
