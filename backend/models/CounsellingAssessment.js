const mongoose = require("mongoose");

const counsellingAssessmentSchema = new mongoose.Schema({
  studentId: { type: String, ref: "Student", required: true, index: true },
  schoolId: { type: String, ref: "School", index: true },
  responses: { type: mongoose.Schema.Types.Mixed, required: true }, // Array of { questionId, selectedAnswer, isCorrect }
  score: { type: Number, required: true },
  totalQuestions: { type: Number, default: 15 },
  status: {
    type: String,
    enum: ["in_progress", "completed"],
    default: "completed",
    index: true,
  },
  completedAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model("CounsellingAssessment", counsellingAssessmentSchema);
