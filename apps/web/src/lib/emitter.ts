import { EventEmitter } from 'events';

// In a real multi-instance deployment, we would use Redis or similar pub/sub.
// For this MVP, we use a global EventEmitter to share state between the Ingest API and the SSE stream API.
const globalAny = global as any;
if (!globalAny.ingestEmitter) {
  globalAny.ingestEmitter = new EventEmitter();
  // Increase max listeners if needed
  globalAny.ingestEmitter.setMaxListeners(100);
}

export const ingestEmitter = globalAny.ingestEmitter;
