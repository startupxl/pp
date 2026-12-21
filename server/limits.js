// Request limits per signed-in account, counted per minute in memory (one server process).
// Not per IP address: behind the host's proxy many people can share one, and a wrong guess
// would lock them all out. Floods without a sign-in are for the host or a CDN to stop.
const WINDOW_MS = 60_000;
let windowStart = 0;
const counts = new Map();

/** Counts one request for `key`; true once it has made more than `max` this minute. */
export function overLimit(key, max, now = Date.now()) {
  if (now - windowStart >= WINDOW_MS) {
    windowStart = now;
    counts.clear();
  }
  const n = (counts.get(key) || 0) + 1;
  counts.set(key, n);
  return n > max;
}

/** Express middleware, after requireAuth(). */
export function limitPerMinute(name, max) {
  return (req, res, next) => {
    if (!overLimit(`${name}:${req.user.uid}`, max)) return next();
    res.set("Retry-After", "60").status(429).json({ error: "That's a lot of requests at once. Wait a minute, then try again." });
  };
}
