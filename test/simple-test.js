import chai from 'chai';
const { expect } = chai;
import { RxHttpServer } from '../dist/index.js';
import http from 'http';

describe('Simple RxHttpServer Test', function() {
  this.timeout(5000);
  
  let server;
  let testServer;
  
  afterEach((done) => {
    if (testServer) {
      testServer.close(() => {
        testServer = null;
        done();
      });
    } else {
      done();
    }
  });
  
  it('should create a server instance', () => {
    server = new RxHttpServer();
    expect(server).to.be.an.instanceOf(RxHttpServer);
  });
  
  it('should handle HTTP requests', (done) => {
    server = new RxHttpServer();
    
    // Handle requests
    const subscription = server.requests.subscribe(({ response }) => {
      response.end('Hello, World!');
    });
    
    // Start the server
    testServer = server.listen(0, () => {
      const port = testServer.address().port;
      
      // Make a test request
      http.get(`http://localhost:${port}`, (res) => {
        let data = '';
        res.on('data', (chunk) => data += chunk);
        res.on('end', () => {
          expect(data).to.equal('Hello, World!');
          subscription.unsubscribe();
          done();
        });
      }).on('error', done);
    });
  });
});
