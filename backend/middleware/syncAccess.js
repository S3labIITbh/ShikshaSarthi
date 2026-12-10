const { timingSafeEqual } = require("node:crypto");
const { readAuthToken } = require("./auth");

function syncRequestHeaders() {
  return process.env.SYNC_API_KEY ? { "X-Sync-Key": process.env.SYNC_API_KEY } : {};
}

function requireSyncAccess(req, res, next) {
  const configured = process.env.SYNC_API_KEY;
  const supplied = req.get("X-Sync-Key");
  if (configured && supplied) {
    const expected = Buffer.from(configured);
    const actual = Buffer.from(supplied);
    if (expected.length === actual.length && timingSafeEqual(expected, actual)) return next();
  }

  const auth = readAuthToken(req);
  if (auth?.role === "superadmin") return next();
  return res.status(auth ? 403 : 401).json({ error: "Sync credentials required" });
}

module.exports = { requireSyncAccess, syncRequestHeaders };
