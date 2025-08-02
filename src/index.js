import { fromEvent } from 'rxjs';
import http from 'http';
import { EventEmitter } from 'events';

export class RxHttpServer extends http.Server {
  constructor() {
    super();
    
    // Convert Node.js events to RxJS Observables
    this.requests = fromEvent(this, 'request', 
      (request, response) => ({ request, response })
    );

    this.closes = fromEvent(this, 'close', () => true);

    this.checkContinues = fromEvent(this, 'checkContinue', 
      (request, response) => ({ request, response })
    );

    this.connects = fromEvent(this, 'connect', 
      (request, socket, head) => ({ request, socket, head })
    );

    this.upgrades = fromEvent(this, 'upgrade', 
      (request, socket, head) => ({ request, socket, head })
    );

    this.clientErrors = fromEvent(this, 'clientError', 
      (exception, socket) => ({ exception, socket })
    );
  }
}

export default RxHttpServer;
