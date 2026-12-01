const mongoose = require("mongoose");

const counsellingQuestionnaireSchema = new mongoose.Schema({
  studentId: { type: String, ref: "Student", required: true, index: true },
  schoolId: { type: String, ref: "School", index: true },
  responses: { type: mongoose.Schema.Types.Mixed, required: true }, // Array/Dict of { questionId, answer, proof }
  status: {
    type: String,
    enum: ["in_progress", "completed"],
    default: "completed",
    index: true,
  },
  completedAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model("CounsellingQuestionnaire", counsellingQuestionnaireSchema);
