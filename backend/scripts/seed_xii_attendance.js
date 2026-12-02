// Safety guard: this script generates RANDOM attendance for the real Class XII-B students.
// It must never run against a real school database by accident.
if (!process.argv.includes("--demo-data")) {
  console.error("Refusing to run: this script generates RANDOM attendance for the real Class XII-B students.\n" +
    "Only use it on a test/demo database, then re-run with --demo-data");
  process.exit(1);
}

const path = require("path");
const mongoose = require("mongoose");
require("dotenv").config({ path: path.join(__dirname, "../.env") });

const Attendance = require("../models/Attendance");
const Student = require("../models/Student");
const Class = require("../models/Class");

async function seedAttendance() {
  const mongoUri = process.env.MONGO_URI || "mongodb://127.0.0.1:27017/app";
  console.log("Connecting to MongoDB:", mongoUri);
  await mongoose.connect(mongoUri);

  const students = await Student.find({ classes: "CLS-12B" }).lean();
  console.log(`Found ${students.length} students in CLS-12B`);

  if (students.length === 0) {
    console.error("No students found in CLS-12B. Please run import_xii_unit_test_results.js first.");
    process.exit(1);
  }

  // Clear existing attendance for CLS-12B to avoid duplicates
  await Attendance.deleteMany({ classId: "CLS-12B" });
  console.log("Cleared existing CLS-12B attendance");

  // Working dates between July 1, 2026 and October 31, 2026 (Mon-Sat, skipping Sundays)
  const startDate = new Date(2026, 6, 1); // July 1, 2026
  const endDate = new Date(2026, 9, 31); // October 31, 2026
  const schoolDates = [];

  let cur = new Date(startDate);
  while (cur <= endDate) {
    // 0 = Sunday, skip Sundays and 2nd/4th Saturdays (standard Indian school calendar)
    const dayOfWeek = cur.getDay();
    if (dayOfWeek !== 0) {
      schoolDates.push(new Date(cur));
    }
    cur.setDate(cur.getDate() + 1);
  }

  console.log(`Generated ${schoolDates.length} school working days (July - October 2026)`);

  // Define target attendance rate profiles by roll number:
  // High performers: 92 - 98%
  // Average performers: 80 - 90%
  // Low attendance / at risk: 58 - 74%
  const lowAttendanceRolls = new Set(["12202", "12203", "12204", "12301", "12303", "12310", "12317"]);
  const highAttendanceRolls = new Set(["12205", "12207", "12209", "12210", "12307", "12309", "12311", "12318"]);

  const attendanceDocs = [];

  for (const st of students) {
    const roll = st.username || st.studentId.replace(/\D/g, "");
    let presentProbability = 0.85; // default average

    if (lowAttendanceRolls.has(roll)) {
      presentProbability = 0.65; // ~65% attendance (critical warning)
    } else if (highAttendanceRolls.has(roll)) {
      presentProbability = 0.95; // ~95% attendance (excellent)
    } else {
      presentProbability = 0.84; // ~84% attendance (moderate)
    }

    for (const date of schoolDates) {
      const year = date.getFullYear();
      const month = String(date.getMonth() + 1).padStart(2, "0");
      const day = String(date.getDate()).padStart(2, "0");
      const dateString = `${year}-${month}-${day}`;

      const rand = Math.random();
      let status = "present";
      let remarks = "";

      if (rand < presentProbability) {
        // Mostly on-time present, occasionally late
        if (rand < 0.05) {
          status = "late";
          remarks = "Late by 15 mins";
        } else {
          status = "present";
        }
      } else {
        // Absent or Excused
        if (Math.random() < 0.25) {
          status = "excused";
          remarks = "Parent medical note";
        } else {
          status = "absent";
          remarks = "Uninformed absence";
        }
      }

      attendanceDocs.push({
        studentId: st.studentId,
        classId: "CLS-12B",
        className: "12",
        schoolId: "SCH-DEMO-01",
        teacherId: "teacher1",
        date,
        dateString,
        status,
        remarks,
      });
    }
  }

  console.log(`Inserting ${attendanceDocs.length} attendance records in bulk...`);
  await Attendance.insertMany(attendanceDocs);
  console.log(` Successfully inserted ${attendanceDocs.length} attendance records for Class XII-B!`);

  await mongoose.disconnect();
}

seedAttendance().catch((err) => {
  console.error("Seeding attendance failed:", err);
  process.exit(1);
});
