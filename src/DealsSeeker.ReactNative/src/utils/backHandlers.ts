/** Ordered Back handlers for Android predictive back (APP.SHELL.001-R18). */
export type BackHandlerFn = () => boolean;

const handlers: BackHandlerFn[] = [];

/** Registers a handler; later registrations run first. Returns an unregister. */
export function registerBackHandler(handler: BackHandlerFn): () => void {
  handlers.push(handler);

  return () => {
    const index = handlers.indexOf(handler);
    if (index >= 0) {
      handlers.splice(index, 1);
    }
  };
}

/**
 * Runs the most recently registered handler that consumes Back and reports
 * whether it was consumed. Nothing is consumed when the registry is empty or
 * every handler declines, so the caller decides the fallback.
 */
export function dispatchBack(): boolean {
  for (let index = handlers.length - 1; index >= 0; index -= 1) {
    if (handlers[index]()) {
      return true;
    }
  }

  return false;
}
