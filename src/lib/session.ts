const sessionEndListeners = new Set<() => void>();

export function onSessionEnd(listener: () => void): () => void {
  sessionEndListeners.add(listener);
  return () => sessionEndListeners.delete(listener);
}

export function emitSessionEnd(): void {
  for (const listener of sessionEndListeners) listener();
}

export function lockSession(): void {
  emitSessionEnd();
}
