/*
  A tiny "something good happened" announcement, so any page can trigger the
  celebration without knowing who draws it (the observer pattern: listeners
  sign up, and every listener is called when the event happens).
*/
type Listener = () => void;
const listeners = new Set<Listener>();

export function celebrate(): void {
  listeners.forEach((listener) => listener());
}

/** Sign up; returns the function that signs off again. */
export function onCelebrate(listener: Listener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
