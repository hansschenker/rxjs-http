import chai from 'chai';
const { expect } = chai;
import { RxHttpServer } from '../src/index.js';

describe('Basic RxHttpServer Test', () => {
  it('should create a server instance', () => {
    const server = new RxHttpServer();
    expect(server).to.be.an.instanceOf(RxHttpServer);
  });

  it('should start and stop the server', (done) => {
    const server = new RxHttpServer();
    
    // Handle requests
    server.requests.subscribe(({ response }) => {
      response.end('Hello, World!');
    });
    
    // Start the server
    const httpServer = server.listen(0, () => {
      const port = httpServer.address().port;
      
      // Make a test request
      fetch(`http://localhost:${port}`)
        .then(res => res.text())
        .then(text => {
          expect(text).to.equal('Hello, World!');
          
          // Close the server
          httpServer.close(() => {
            done();
          });
        })
        .catch(done);
    });
  });
});
