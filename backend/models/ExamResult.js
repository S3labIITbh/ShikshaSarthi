const mongoose = require("mongoose");

const studentScoreSchema = new mongoose.Schema({
  sNo: { type: Number, required: true },
  studentId: { type: String, required: false },
  rollNo: { type: String, required: true },
  studentName: { type: String, required: true },
  stream: { type: String, default: "" }, // e.g. "Maths" / "Biology" (Class XI-XII)
  vocationalTrade: { type: String, default: "" }, // e.g. "Media & Entertainment" / "Health Care"
  // subjectKey -> number, or null when absent
  marks: {
    type: mongoose.Schema.Types.Mixed,
    default: {},
  },
  totalMarks: { type: Number, default: 0 },
  percentage: { type: Number, default: 0 },
  division: { type: String, default: "" }, // "I", "II", "III", "F"
  result: { type: String, default: "FAIL" }, // "PASS", "FAIL"
  remarks: { type: String, default: "" },
});

const subjectSummarySchema = new mongoose.Schema({
  subject: { type: String, required: true },
  enrolled: { type: Number, default: 0 },
  present: { type: Number, default: 0 },
  passed: { type: Number, default: 0 },
  passPercentage: { type: Number, default: 0 },
  failed: { type: Number, default: 0 },
  subjectTeacher: { type: String, default: "" },
});

const examResultSchema = new mongoose.Schema(
  {
    examId: { type: String, required: true, unique: true, index: true },
    schoolId: { type: String, ref: "School", required: true, index: true },
    classId: { type: String, ref: "Class", required: true, index: true },
    className: { type: String, required: true }, // e.g. "12"
    section: { type: String, default: "B" },
    academicYear: { type: String, required: true, default: "2026", index: true },
    examName: { type: String, required: true }, // e.g. "CLASS XII – UNIT TEST RESULT SHEET (JULY-26)"
    examType: {
      type: String,
      enum: [
        "unit_test_1",
        "unit_test_2",
        "unit_test_3",
        "quarterly",
        "half_yearly",
        "pre_board",
        "annual",
        "class_test",
        "custom",
      ],
      default: "unit_test_1",
      index: true,
    },
    subjectScope: {
      type: String,
      enum: ["all_subjects", "single_subject"],
      default: "all_subjects",
    },
    singleSubjectKey: { type: String, default: "" },
    month: { type: String, default: "July" }, // "July", "August", "September", etc.
    maxMarksPerSubject: { type: Number, default: 20 },
    totalMaxMarks: { type: Number, default: 100 },
    passPercentageThreshold: { type: Number, default: 33 },
    subjects: [
      {
        key: { type: String, required: true },
        name: { type: String, required: true },
        nameHindi: { type: String },
        maxMarks: { type: Number, required: true },
        passMarks: { type: Number, default: 7 },
        teacher: { type: String, default: "" },
      },
    ],
    studentScores: [studentScoreSchema],
    subjectwiseSummary: [subjectSummarySchema],
    overallSummary: {
      enrolled: { type: Number, default: 0 },
      present: { type: Number, default: 0 },
      passed: { type: Number, default: 0 },
      passPercentage: { type: Number, default: 0 },
      failed: { type: Number, default: 0 },
      failedInOne: { type: Number, default: 0 },
      failedInTwo: { type: Number, default: 0 },
    },
    calculationFormula: {
      type: String,
      enum: ["top5_board", "all_subjects", "custom"],
      default: "top5_board", // Chhattisgarh board standard: D+E+F+G+H
    },
    status: {
      type: String,
      enum: ["draft", "published", "archived"],
      default: "published",
    },
    recordedBy: { type: String, default: "" },
  },
  { timestamps: true, optimisticConcurrency: true }
);

module.exports = mongoose.model("ExamResult", examResultSchema);
