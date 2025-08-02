import chai from 'chai';
const { expect } = chai;
import { Server } from 'http';
import { AddressInfo } from 'net';
import { after, before, describe, it } from 'mocha';
import supertest from 'supertest';
import RxHttpServer from '../src/index';

describe('RxHttpServer', () => {
  let server: RxHttpServer;
  let testServer: Server;
  let baseUrl: string;

  before((done) => {
    server = new RxHttpServer();
    
    // Simple request handler for testing
    server.requests.subscribe(({ request, response }) => {
      if (request.url === '/test') {
        response.end(JSON.stringify({ message: 'Test successful' }));
      } else {
        response.statusCode = 404;
        response.end(JSON.stringify({ error: 'Not Found' }));
      }
    });

    testServer = server.listen(0, () => {
      const address = testServer.address() as AddressInfo;
      baseUrl = `http://localhost:${address.port}`;
      done();
    });
  });

  after((done) => {
    if (testServer) {
      testServer.close(() => {
        // Add a small delay to ensure all resources are released
        setTimeout(done, 100);
      });
    } else {
      done();
    }
  });

  describe('HTTP Server', () => {
    it('should handle HTTP requests', async () => {
      const response = await supertest(baseUrl)
        .get('/test')
        .expect(200);
      
      // Parse the response text as JSON since supertest might not auto-parse
      const responseBody = JSON.parse(response.text);
      expect(responseBody).to.deep.equal({ message: 'Test successful' });
    });

    it('should return 404 for unknown routes', async () => {
      await supertest(baseUrl).get('/unknown').expect(404);
    });
  });

  describe('Event Observables', () => {
    it('should emit close event', function(done) {
      // Track if done has been called
      let isDone = false;
      
      const subscription = server.closes.subscribe({
        next: () => {
          if (!isDone) {
            isDone = true;
            subscription.unsubscribe();
            done();
          }
        },
        error: (err) => {
          if (!isDone) {
            isDone = true;
            done(err);
          }
        }
      });
      
      // Close and restart the server
      testServer.close(() => {
        testServer = server.listen(0);
      });
    }).timeout(5000);

    it('should handle client errors', async function() {
      // Increase timeout for this test
      this.timeout(10000);
      
      // Track if done has been called
      let isDone = false;
      let client: any = null;
      let subscription: any = null;
      
      // Helper function to clean up resources
      const cleanup = (err?: any) => {
        if (isDone) return;
        isDone = true;
        
        if (subscription) {
          subscription.unsubscribe();
          subscription = null;
        }
        
        if (client) {
          try {
            client.destroy();
          } catch (e) {
            console.error('Error destroying client:', e);
          }
          client = null;
        }
        
        // Re-throw the error to fail the test
        if (err) {
          throw err;
        }
      };
      
      try {
        // Set up the error subscription
        const errorPromise = new Promise<void>((resolve, reject) => {
          subscription = server.clientErrors.subscribe({
            next: ({ exception }) => {
              try {
                expect(exception).to.be.an('Error');
                cleanup();
                resolve();
              } catch (err) {
                cleanup(err);
                reject(err);
              }
            },
            error: (err) => {
              const error = new Error(`Error in clientErrors observable: ${err.message}`);
              cleanup(error);
              reject(error);
            }
          });
        });
        
        // Dynamically import the net module
        const net = await import('net');
        const port = (testServer.address() as AddressInfo).port;
        
        // Create a client that will trigger an error
        client = net.createConnection({ port }, () => {
          try {
            // Send a malformed HTTP request
            client.write('INVALID_HTTP_REQUEST\r\n\r\n');
          } catch (err) {
            cleanup(err);
            throw err;
          }
        });
        
        // Handle client errors (expected)
        client.on('error', () => {
          // This is expected, do nothing
        });
        
        // Set a timeout to fail the test if it takes too long
        const timeoutPromise = new Promise((_, reject) => {
          setTimeout(() => {
            if (!isDone) {
              const error = new Error('Test timeout: Client error not received');
              cleanup(error);
              reject(error);
            }
          }, 8000);
        });
        
        // Wait for either the error or the timeout
        await Promise.race([errorPromise, timeoutPromise]);
        
      } catch (err) {
        cleanup(err);
        throw err;
      }
    });
  });
});
