// One-time repair for students created by an older import_xii_unit_test_results.js,
// which hashed the password twice so those accounts could never log in.
// Resets their password to the import default and forces a change on next login.
//
//   node scripts/reset_imported_student_passwords.js            # dry run: lists accounts
//   node scripts/reset_imported_student_passwords.js --confirm  # apply
//
// Optional: --prefix=STU-XII-  (studentId prefix to repair, default STU-XII-)
const path = require("path");
const mongoose = require("mongoose");
require("dotenv").config({ path: path.join(__dirname, "../.env") });
const { getMongoUri } = require("../config/appConfig");
const Student = require("../models/Student");

const DEFAULT_PASSWORD = "Student@123";
const confirm = process.argv.includes("--confirm");
const prefixArg = process.argv.find((a) => a.startsWith("--prefix="));
const prefix = prefixArg ? prefixArg.split("=")[1] : "STU-XII-";

(async () => {
  const uri = getMongoUri().mongoUri;
  console.log("MongoDB:", uri.replace(/\/\/([^:]+):([^@]+)@/, "//$1:***@"));
  await mongoose.connect(uri);
  const escaped = prefix.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const students = await Student.find({ studentId: { $regex: `^${escaped}` } });
  let locked = 0;
  for (const s of students) {
    if (await s.comparePassword(DEFAULT_PASSWORD)) continue; // already usable
    locked++;
    console.log(`${confirm ? "Resetting" : "Would reset"} ${s.studentId} (${s.name})`);
    if (confirm) {
      s.password = DEFAULT_PASSWORD; // hashed once by the model's pre-save hook
      s.must_change_password = true;
      await s.save();
    }
  }
  console.log(`${students.length} matching students, ${locked} ${confirm ? "reset" : "would be reset (re-run with --confirm)"}.`);
  console.log("Note: this also resets anyone who already changed away from the default password.");
  await mongoose.disconnect();
})().catch((err) => {
  console.error(err);
  process.exit(1);
});
