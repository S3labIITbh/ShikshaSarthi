const mongoose = require("mongoose");

const counsellingFeedbackSchema = new mongoose.Schema({
  studentId: { type: String, ref: "Student", required: true, index: true },
  teacherId: { type: String, ref: "Teacher", required: true, index: true },
  schoolId: { type: String, ref: "School", index: true },
  ratings: { type: mongoose.Schema.Types.Mixed, required: true }, // Array of { questionId, rating }
  strongestAreas: [{ type: String }],
  interestedAreas: [{ type: String }],
  workingStyle: { type: String },
  comment: { type: String },
  status: {
    type: String,
    enum: ["in_progress", "completed"],
    default: "completed",
    index: true,
  },
  completedAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model("CounsellingFeedback", counsellingFeedbackSchema);
