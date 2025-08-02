import chai from 'chai';
const { expect } = chai;
import { Server } from 'http';
import { AddressInfo } from 'net';
import { describe, it, afterEach } from 'mocha';
import { Subscription } from 'rxjs';
import RxHttpServer from '../src/index';

describe('RxHttpServer - Simplified Tests', () => {
  let server: RxHttpServer;
  let testServer: Server;
  let subscription: Subscription;

  afterEach((done) => {
    if (subscription) {
      subscription.unsubscribe();
    }
    if (testServer) {
      testServer.close(() => {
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

  it('should start and stop a server', (done) => {
    server = new RxHttpServer();
    
    // Set up a simple request handler
    subscription = server.requests.subscribe(({ response }) => {
      response.end('OK');
    });

    testServer = server.listen(0, () => {
      const port = (testServer.address() as AddressInfo).port;
      expect(port).to.be.a('number');
      testServer.close(done);
    });
  });
});
