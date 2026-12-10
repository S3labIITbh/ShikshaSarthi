const { createHash } = require("node:crypto");
const { Types } = require("mongoose");

function stableRecordId(...parts) {
  const hex = createHash("sha256").update(JSON.stringify(parts)).digest("hex");
  return new Types.ObjectId(hex.slice(0, 24));
}

module.exports = { stableRecordId };
