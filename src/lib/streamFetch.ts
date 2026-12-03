/*
  The short address passes requests on through Google's hosting, which waits
  for the whole answer. NEXT_PUBLIC_STREAM_ORIGIN is the server's own address,
  which sends it word by word and allows long uploads. Empty (local development) = just use this site.
*/
const STREAM_ORIGIN = process.env.NEXT_PUBLIC_STREAM_ORIGIN ?? "";

export async function streamFetch(path: string, options: RequestInit): Promise<Response> {
  if (STREAM_ORIGIN !== "" && STREAM_ORIGIN !== window.location.origin) {
    try {
      return await fetch(STREAM_ORIGIN + path, options);
    } catch (error) {
      // Blocked or unreachable (a strict network, say): the slower way still works
      if (options.signal?.aborted) throw error;
      console.warn("Direct connection failed, using this site instead.", error);
    }
  }
  return fetch(path, options);
}
