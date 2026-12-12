// outside services can stall, and a request waiting on one holds its memory until the service answers.
// every outside fetch passes one of these as its signal, so a stalled service fails like any other error.
export const requestTimeout = () => AbortSignal.timeout(10000);

// the updaters fetch larger responses and nobody waits on them
export const updaterTimeout = () => AbortSignal.timeout(15000);
