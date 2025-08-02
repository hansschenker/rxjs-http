import { Observable } from 'rxjs';
import { IncomingMessage, Server as HttpServer, ServerResponse, createServer } from 'http';
import { Socket } from 'net';

export interface RequestResponsePair {
  request: IncomingMessage;
  response: ServerResponse;
}

export interface ConnectParams {
  request: IncomingMessage;
  socket: Socket;
  head: Buffer;
}

export interface ClientErrorParams {
  exception: Error;
  socket: Socket;
}

// Event map for type-safe event handling
type EventMap = {
  request: [IncomingMessage, ServerResponse];
  close: [];
  checkContinue: [IncomingMessage, ServerResponse];
  connect: [IncomingMessage, Socket, Buffer];
  upgrade: [IncomingMessage, Socket, Buffer];
  clientError: [Error, Socket];
  connection: [Socket];
  timeout: [];
  checkExpectation: [IncomingMessage, Socket, Buffer];
  dropRequest: [IncomingMessage, Socket];
  error: [Error];
};

export class RxHttpServer {
  // Internal HTTP server instance
  private server: HttpServer;
  
  // Core HTTP events
  public readonly requests: Observable<RequestResponsePair>;
  public readonly closes: Observable<void>;
  public readonly checkContinues: Observable<RequestResponsePair>;
  public readonly connects: Observable<ConnectParams>;
  public readonly upgrades: Observable<ConnectParams>;
  public readonly clientErrors: Observable<ClientErrorParams>;
  
  // Additional server events
  public readonly connections: Observable<Socket>;
  public readonly timeouts: Observable<void>;
  public readonly expectationChecks: Observable<{
    request: IncomingMessage;
    socket: Socket;
    head: Buffer;
  }>;
  public readonly droppedRequests: Observable<{
    request: IncomingMessage;
    socket: Socket;
  }>;
  public readonly serverErrors: Observable<Error>;
  
  // Server methods that will be delegated
  public readonly listen: HttpServer['listen'];
  public readonly close: HttpServer['close'];
  public readonly setTimeout: (msecs: number, callback?: () => void) => this;
  public maxHeadersCount: number;
  public timeout: number;
  public keepAliveTimeout: number;
  public maxConnections: number;
  public requestTimeout: number;
  public headersTimeout: number;

  constructor() {
    this.server = createServer();
    
    // Helper function to create strongly-typed event observables
    const createEvent = <K extends keyof EventMap>(
      eventName: K,
      transform?: (...args: EventMap[K]) => any
    ): Observable<any> => {
      return new Observable(subscriber => {
        const listener = (...args: EventMap[K]) => {
          try {
            const result = transform ? transform(...args) : args.length === 1 ? args[0] : args;
            subscriber.next(result);
          } catch (error) {
            subscriber.error(error);
          }
        };
        
        this.server.on(eventName, listener as any);
        
        return () => {
          this.server.off(eventName, listener as any);
        };
      });
    };



    // Core HTTP events
    this.requests = createEvent('request', (request, response) => ({
      request,
      response
    }));

    this.closes = createEvent('close');

    this.checkContinues = createEvent('checkContinue', (request, response) => ({
      request,
      response
    }));

    this.connects = createEvent('connect', (request, socket, head) => ({
      request,
      socket,
      head
    }));

    this.upgrades = createEvent('upgrade', (request, socket, head) => ({
      request,
      socket,
      head
    }));

    this.clientErrors = createEvent('clientError', (exception, socket) => ({
      exception,
      socket
    }));

    // Additional server events
    this.connections = createEvent('connection', socket => socket);
    this.timeouts = createEvent('timeout');
    
    this.expectationChecks = createEvent('checkExpectation', (request, socket, head) => ({
      request,
      socket,
      head
    }));

    this.droppedRequests = createEvent('dropRequest', (request, socket) => ({
      request,
      socket
    }));

    this.serverErrors = createEvent('error', error => error);

    // Set default timeout (60 seconds)
    this.timeout = 60000;
    this.keepAliveTimeout = 5000; // 5 seconds
    this.maxConnections = 0; // 0 means no limit
    this.maxHeadersCount = 2000; // Default from Node.js
    this.requestTimeout = 300000; // 5 minutes
    this.headersTimeout = 60000; // 1 minute
    
    // Delegate common server methods
    this.listen = this.server.listen.bind(this.server);
    this.close = this.server.close.bind(this.server);
    this.setTimeout = ((msecs: number, callback?: () => void) => {
      this.timeout = msecs;
      if (callback) {
        setTimeout(callback, msecs);
      }
      return this;
    }) as any;
    
    // Set the server timeouts
    this.server.timeout = this.timeout;
    this.server.keepAliveTimeout = this.keepAliveTimeout;
    this.server.maxHeadersCount = this.maxHeadersCount;
    
    // Set up request timeout handling
    this.server.on('request', (_req, res) => {
      if (this.requestTimeout > 0) {
        res.setTimeout(this.requestTimeout, () => {
          if (!res.headersSent) {
            res.statusCode = 408;
            res.end('Request Timeout');
          }
        });
      }
    });
    
    // Set up headers timeout handling
    if ('headersTimeout' in this.server) {
      (this.server as any).headersTimeout = this.headersTimeout;
    }
  }
  
  // EventEmitter methods with proper type safety
  public addListener(event: string, listener: (...args: any[]) => void): this {
    this.server.addListener(event, listener);
    return this;
  }
  
  public removeListener(event: string, listener: (...args: any[]) => void): this {
    this.server.removeListener(event, listener);
    return this;
  }
  
  public on(event: string, listener: (...args: any[]) => void): this {
    this.server.on(event, listener);
    return this;
  }
  
  public off(event: string, listener: (...args: any[]) => void): this {
    if (typeof this.server.off === 'function') {
      (this.server as any).off(event, listener);
    } else {
      this.removeListener(event, listener);
    }
    return this;
  }
  
  public once(event: string, listener: (...args: any[]) => void): this {
    this.server.once(event, listener);
    return this;
  }
  
  public prependListener(event: string, listener: (...args: any[]) => void): this {
    (this.server as any).prependListener(event, listener);
    return this;
  }
  
  public prependOnceListener(event: string, listener: (...args: any[]) => void): this {
    (this.server as any).prependOnceListener(event, listener);
    return this;
  }
  
  public eventNames() {
    return this.server.eventNames();
  }
  
  public getMaxListeners(): number {
    return this.server.getMaxListeners();
  }
  
  public setMaxListeners(n: number): this {
    this.server.setMaxListeners(n);
    return this;
  }
  
  public getMaxHeaderSize(): number {
    return (this.server as any).maxHeadersCount || 0;
  }
  
  // Address info
  public address() {
    return this.server.address();
  }
  
  // Get active connections
  public getConnections(cb: (error: Error | null, count: number) => void): void {
    this.server.getConnections(cb);
  }
  
  // Additional helper methods
  public getConnectionsAsync(): Promise<number> {
    return new Promise((resolve, reject) => {
      this.getConnections((err, count) => {
        if (err) return reject(err);
        resolve(count);
      });
    });
  }
  
  // Close the server
  public closeAsync(): Promise<void> {
    return new Promise((resolve, reject) => {
      this.close((err) => {
        if (err) return reject(err);
        resolve();
      });
    });
  }
}

export default RxHttpServer;
