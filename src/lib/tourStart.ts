/* Lets any button start the tour again (same idea as celebrate.ts: listeners sign up and get called). */
type Listener = () => void;
const listeners = new Set<Listener>();

export function startTour(): void {
  listeners.forEach((listener) => listener());
}
export function onStartTour(listener: Listener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
