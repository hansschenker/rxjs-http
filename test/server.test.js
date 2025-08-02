import { expect } from 'chai';
import http from 'http';
import RxHttpServer from '../src/index.js';

describe('RxHttpServer', () => {
  let server;
  const PORT = 3001;

  beforeEach(() => {
    server = new RxHttpServer();
  });

  afterEach((done) => {
    if (server.listening) {
      server.close(done);
    } else {
      done();
    }
  });

  it('should create an instance of http.Server', () => {
    expect(server).to.be.instanceOf(http.Server);
  });

  it('should handle HTTP requests', (done) => {
    server.requests.subscribe(({ response }) => {
      response.end('Test response');
    });

    server.listen(PORT, () => {
      http.get(`http://localhost:${PORT}`, (res) => {
        let data = '';
        res.on('data', (chunk) => {
          data += chunk;
        });
        res.on('end', () => {
          expect(data).to.equal('Test response');
          done();
        });
      });
    });
  });

  it('should emit close event', (done) => {
    server.closes.subscribe((closed) => {
      expect(closed).to.be.true;
      done();
    });

    server.listen(0, () => {
      server.close();
    });
  });
});
