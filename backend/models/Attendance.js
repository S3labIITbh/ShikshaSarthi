const mongoose = require("mongoose");

const attendanceSchema = new mongoose.Schema({
  studentId: { type: String, ref: "Student", required: true, index: true },
  classId: { type: String, ref: "Class", required: true, index: true },
  className: { type: String },
  schoolId: { type: String, ref: "School", required: true, index: true },
  teacherId: { type: String, ref: "Teacher", required: true, index: true },
  date: { type: Date, required: true, index: true },
  dateString: { type: String, required: true, index: true }, // "YYYY-MM-DD"
  status: {
    type: String,
    enum: ["present", "absent", "late", "excused"],
    default: "present",
    index: true,
  },
  remarks: { type: String, default: "" },
  createdAt: { type: Date, default: Date.now },
});

// Enforce one record per student per class per day
attendanceSchema.index({ studentId: 1, classId: 1, dateString: 1 }, { unique: true });

module.exports = mongoose.model("Attendance", attendanceSchema);
