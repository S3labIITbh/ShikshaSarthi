const express = require("express");
const router = express.Router();
const { z } = require("zod");
const xlsx = require("xlsx");
const ExamResult = require("../models/ExamResult");
const Student = require("../models/Student");
const Class = require("../models/Class");
const {
  validateScores,
  calculateStudentScore,
  calculateSummaries,
  isAbsent,
} = require("../utils/examCalculations");

const EXAM_TYPES = [
  "unit_test_1",
  "unit_test_2",
  "unit_test_3",
  "quarterly",
  "half_yearly",
  "pre_board",
  "annual",
  "class_test",
  "custom",
];

// Default subject sets (CG Board). Teacher names are left blank for the school to fill in.
const SUBJECT_CATALOG = {
  hindi: { name: "Hindi", nameHindi: "हिन्दी" },
  english: { name: "English", nameHindi: "अंग्रेजी" },
  mathematics: { name: "Mathematics", nameHindi: "गणित" },
  science: { name: "Science", nameHindi: "विज्ञान" },
  socialScience: { name: "Social Science", nameHindi: "सामाजिक विज्ञान" },
  physics: { name: "Physics", nameHindi: "भौतिक विज्ञान" },
  chemistry: { name: "Chemistry", nameHindi: "रसायन विज्ञान" },
  streamSubject: { name: "Maths / Biology", nameHindi: "गणित / जीव विज्ञान" },
  vocational: { name: "Media & Entertainment / Health Care", nameHindi: "मीडिया एवं मनोरंजन / हेल्थ केयर" },
};
const SECONDARY_KEYS = ["hindi", "english", "mathematics", "science", "socialScience"];
const SENIOR_KEYS = ["hindi", "vocational", "physics", "chemistry", "streamSubject", "english"];

function buildSubjects(keys, maxMarks) {
  const passMarks = Math.ceil(maxMarks * 0.33);
  return keys.map((key) => ({
    key,
    name: SUBJECT_CATALOG[key]?.name || key,
    nameHindi: SUBJECT_CATALOG[key]?.nameHindi || "",
    maxMarks,
    passMarks,
    teacher: "",
  }));
}

const zodMessage = (err) => err.issues.map((i) => `${i.path.join(".") || "body"}: ${i.message}`);

function findExam(id) {
  return ExamResult.findOne({
    $or: [{ examId: id }, ...(/^[0-9a-fA-F]{24}$/.test(id) ? [{ _id: id }] : [])],
  });
}

function examCalcInput(exam) {
  return {
    subjects: exam.subjects,
    maxMarksPerSubject: exam.maxMarksPerSubject,
    totalMaxMarks: exam.totalMaxMarks,
    subjectScope: exam.subjectScope,
  };
}

function recalculate(exam, studentScores) {
  const calc = examCalcInput(exam);
  const scores = studentScores.map((s, idx) => calculateStudentScore({ ...s, sNo: idx + 1 }, calc));
  const prev = (exam.subjectwiseSummary || []).map((p) => (p.toObject ? p.toObject() : p));
  const { subjectwiseSummary, overallSummary } = calculateSummaries(scores, exam.subjects, exam.maxMarksPerSubject, prev);
  exam.studentScores = scores;
  exam.subjectwiseSummary = subjectwiseSummary;
  exam.overallSummary = overallSummary;
}

const subjectSchema = z.object({
  key: z.string().min(1),
  name: z.string().min(1),
  nameHindi: z.string().optional(),
  maxMarks: z.number().positive(),
  passMarks: z.number().min(0).optional(),
  teacher: z.string().optional(),
});

const createExamSchema = z.object({
  examName: z.string().min(1, "Exam name is required"),
  schoolId: z.string().optional(),
  classId: z.string().min(1, "Class ID is required"),
  className: z.string().optional(),
  section: z.string().optional(),
  academicYear: z.string().optional().default(String(new Date().getFullYear())),
  examType: z.enum(EXAM_TYPES).default("unit_test_1"),
  subjectScope: z.enum(["all_subjects", "single_subject"]).optional().default("all_subjects"),
  singleSubjectKey: z.string().optional().default(""),
  month: z.string().optional().default(""),
  maxMarksPerSubject: z.number().positive().default(20),
  totalMaxMarks: z.number().positive().optional(),
  subjects: z.array(subjectSchema).optional(),
  studentScores: z.array(z.any()).optional(),
  calculationFormula: z.enum(["top5_board", "all_subjects", "custom"]).default("top5_board"),
  recordedBy: z.string().optional(),
});

const updateExamMarksSchema = z.object({
  examName: z.string().min(1).optional(),
  status: z.enum(["draft", "published", "archived"]).optional(),
  maxMarksPerSubject: z.number().positive().optional(),
  totalMaxMarks: z.number().positive().optional(),
  subjects: z.array(subjectSchema).min(1).optional(),
  studentScores: z.array(z.any()).min(1, "At least one student score is required"),
});

// 1. GET /api/exam-results: list exams of one school or class
router.get("/", async (req, res) => {
  try {
    const { schoolId, classId, className, academicYear, examType } = req.query;
    if (!schoolId && !classId) {
      return res.status(400).json({ success: false, message: "schoolId or classId is required" });
    }
    const filter = {};
    if (schoolId) filter.schoolId = schoolId;
    if (classId) filter.classId = classId;
    if (className) filter.className = className;
    if (academicYear) filter.academicYear = academicYear;
    if (examType) filter.examType = examType;

    const exams = await ExamResult.find(filter).sort({ createdAt: -1 }).select("-studentScores.remarks").lean();
    res.json({ success: true, count: exams.length, data: exams });
  } catch (err) {
    console.error("Error fetching exams:", err);
    res.status(500).json({ success: false, message: err.message });
  }
});

// 2. GET /api/exam-results/:id
router.get("/:id", async (req, res) => {
  try {
    const exam = await findExam(req.params.id).lean();
    if (!exam) {
      return res.status(404).json({ success: false, message: "Exam result sheet not found" });
    }
    res.json({ success: true, data: exam });
  } catch (err) {
    console.error("Error fetching exam:", err);
    res.status(500).json({ success: false, message: err.message });
  }
});

// 3. POST /api/exam-results: create a result sheet for a class
router.post("/", async (req, res) => {
  try {
    const parsed = createExamSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ success: false, errors: zodMessage(parsed.error) });
    }
    const v = parsed.data;

    const cls = await Class.findOne({ classId: v.classId }).lean();
    const schoolId = cls?.schoolId || v.schoolId;
    if (!schoolId) {
      return res.status(400).json({ success: false, errors: ["schoolId is required (class not found)"] });
    }
    if (cls && v.schoolId && v.schoolId !== cls.schoolId) {
      return res.status(400).json({ success: false, errors: ["schoolId does not match the class's school"] });
    }
    const className = cls?.className || v.className;
    if (!className) {
      return res.status(400).json({ success: false, errors: ["className is required (class not found)"] });
    }
    const section = v.section ?? cls?.section ?? "";

    const isSingle = v.subjectScope === "single_subject" || v.examType === "class_test";
    const isSecondary = !/^(11|12)$/.test(String(className));
    let subjects = v.subjects && v.subjects.length ? v.subjects : null;
    if (!subjects) {
      if (isSingle) {
        const key = v.singleSubjectKey || (isSecondary ? "science" : "physics");
        subjects = buildSubjects([key], v.maxMarksPerSubject);
      } else {
        subjects = buildSubjects(isSecondary ? SECONDARY_KEYS : SENIOR_KEYS, v.maxMarksPerSubject);
      }
    }

    const countedSubjects = isSingle ? 1 : Math.min(subjects.length, 5);
    const totalMaxMarks = isSingle
      ? subjects[0].maxMarks
      : v.totalMaxMarks || subjects.slice(0, countedSubjects).reduce((a, s) => a + s.maxMarks, 0);

    // Rows: provided scores, or one row per student enrolled in the class.
    let rows = v.studentScores;
    if (!rows || rows.length === 0) {
      const studentDocs = cls?.students?.length
        ? await Student.find({ studentId: { $in: cls.students }, schoolId }).lean()
        : [];
      rows = studentDocs
        .sort((a, b) => String(a.username || a.studentId).localeCompare(String(b.username || b.studentId), undefined, { numeric: true }))
        .map((st) => ({
          studentId: st.studentId,
          rollNo: String(st.metadata?.rollNo || st.username || st.studentId),
          studentName: st.name,
          stream: st.metadata?.stream || "",
          vocationalTrade: st.metadata?.vocationalTrade || "",
          marks: Object.fromEntries(subjects.map((s) => [s.key, 0])),
          remarks: "",
        }));
    }

    const markErrors = validateScores(rows, subjects, v.maxMarksPerSubject);
    if (markErrors.length) {
      return res.status(400).json({ success: false, errors: markErrors });
    }

    const examDoc = new ExamResult({
      examId: `EXAM-${v.academicYear}-${className}${section}-${Date.now()}`,
      schoolId,
      classId: v.classId,
      className,
      section,
      academicYear: v.academicYear,
      examName: v.examName,
      examType: isSingle ? "class_test" : v.examType,
      subjectScope: isSingle ? "single_subject" : "all_subjects",
      singleSubjectKey: isSingle ? subjects[0].key : "",
      month: v.month,
      maxMarksPerSubject: v.maxMarksPerSubject,
      totalMaxMarks,
      passPercentageThreshold: 33,
      subjects,
      calculationFormula: v.calculationFormula,
      status: "published",
      recordedBy: req.auth?.identifier || v.recordedBy || "",
    });
    recalculate(examDoc, rows);

    await examDoc.save();
    res.status(201).json({ success: true, data: examDoc });
  } catch (err) {
    console.error("Error creating exam:", err);
    res.status(500).json({ success: false, message: err.message });
  }
});

// 4. PUT /api/exam-results/:id: update marks (everything is recalculated on the server)
router.put("/:id", async (req, res) => {
  try {
    const parsed = updateExamMarksSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ success: false, errors: zodMessage(parsed.error) });
    }
    const v = parsed.data;

    const exam = await findExam(req.params.id);
    if (!exam) {
      return res.status(404).json({ success: false, message: "Exam result sheet not found" });
    }

    if (v.examName) exam.examName = v.examName;
    if (v.status) exam.status = v.status;
    if (v.maxMarksPerSubject) exam.maxMarksPerSubject = v.maxMarksPerSubject;
    if (v.totalMaxMarks) exam.totalMaxMarks = v.totalMaxMarks;
    if (v.subjects) exam.subjects = v.subjects;

    const markErrors = validateScores(v.studentScores, exam.subjects, exam.maxMarksPerSubject);
    if (markErrors.length) {
      return res.status(400).json({ success: false, errors: markErrors });
    }

    recalculate(exam, v.studentScores);
    await exam.save();

    res.json({ success: true, message: "Marksheet updated and recalculated successfully", data: exam });
  } catch (err) {
    console.error("Error updating exam marks:", err);
    res.status(500).json({ success: false, message: err.message });
  }
});

// 5. POST /api/exam-results/:id/students: add a student row
router.post("/:id/students", async (req, res) => {
  try {
    const { rollNo, studentName, stream, vocationalTrade, marks } = req.body || {};
    if (!rollNo || !studentName) {
      return res.status(400).json({ success: false, message: "Roll number and student name are required" });
    }

    const exam = await findExam(req.params.id);
    if (!exam) {
      return res.status(404).json({ success: false, message: "Exam result sheet not found" });
    }
    if (exam.studentScores.some((s) => String(s.rollNo) === String(rollNo))) {
      return res.status(400).json({ success: false, message: "Student with this roll number already exists in marksheet" });
    }

    // Link to the real student in this class when the roll number matches one.
    const cls = await Class.findOne({ classId: exam.classId }).lean();
    const linked = cls?.students?.length
      ? await Student.findOne({
          studentId: { $in: cls.students },
          $or: [{ username: String(rollNo) }, { "metadata.rollNo": String(rollNo) }, { studentId: String(rollNo) }],
        }).lean()
      : null;

    const row = {
      studentId: linked?.studentId || "",
      rollNo: String(rollNo),
      studentName,
      stream: stream || linked?.metadata?.stream || "",
      vocationalTrade: vocationalTrade || linked?.metadata?.vocationalTrade || "",
      marks: marks || Object.fromEntries(exam.subjects.map((s) => [s.key, 0])),
      remarks: "",
    };
    const markErrors = validateScores([row], exam.subjects, exam.maxMarksPerSubject);
    if (markErrors.length) {
      return res.status(400).json({ success: false, errors: markErrors });
    }

    const current = exam.studentScores.map((s) => (s.toObject ? s.toObject() : s));
    recalculate(exam, [...current, row]);
    await exam.save();
    res.status(201).json({ success: true, data: exam });
  } catch (err) {
    console.error("Error adding student to exam:", err);
    res.status(500).json({ success: false, message: err.message });
  }
});

// 6. DELETE /api/exam-results/:id/students/:rollNo
router.delete("/:id/students/:rollNo", async (req, res) => {
  try {
    const exam = await findExam(req.params.id);
    if (!exam) {
      return res.status(404).json({ success: false, message: "Exam result sheet not found" });
    }
    const before = exam.studentScores.length;
    const remaining = exam.studentScores
      .filter((s) => String(s.rollNo) !== String(req.params.rollNo))
      .map((s) => (s.toObject ? s.toObject() : s));
    if (remaining.length === before) {
      return res.status(404).json({ success: false, message: "Roll number not found in marksheet" });
    }
    recalculate(exam, remaining);
    await exam.save();
    res.json({ success: true, message: "Student removed from marksheet", data: exam });
  } catch (err) {
    console.error("Error removing student:", err);
    res.status(500).json({ success: false, message: err.message });
  }
});

// 7. DELETE /api/exam-results/:id: soft delete, so the deletion syncs to other servers
router.delete("/:id", async (req, res) => {
  try {
    const exam = await findExam(req.params.id);
    if (!exam) {
      return res.status(404).json({ success: false, message: "Exam result sheet not found" });
    }
    await ExamResult.updateOne(
      { _id: exam._id },
      { $set: { isDeleted: true, synced: false, updatedAt: new Date() } }
    );
    res.json({ success: true, message: "Exam result sheet deleted successfully" });
  } catch (err) {
    console.error("Error deleting exam:", err);
    res.status(500).json({ success: false, message: err.message });
  }
});

// 8. GET /api/exam-results/student/:studentId: Get student report card across all exams
// Scoped to the student's own school. A row matches by studentId; a row without
// a studentId matches by roll number only inside one of the student's own classes.
router.get("/student/:studentId", async (req, res) => {
  try {
    const { studentId } = req.params;
    const student = await Student.findOne({ studentId }).lean();
    if (!student) {
      return res.status(404).json({ success: false, message: "Student not found" });
    }

    const studentClasses = new Set((student.classes || []).map(String));
    const rollKeys = new Set([student.username, student.metadata?.rollNo].filter(Boolean).map(String));

    const allExams = await ExamResult.find({
      status: "published",
      schoolId: student.schoolId,
      $or: [{ "studentScores.studentId": studentId }, { classId: { $in: [...studentClasses] } }],
    })
      .sort({ createdAt: 1 })
      .lean();

    const studentReports = [];
    for (const exam of allExams) {
      const scores = exam.studentScores || [];
      const studentRecord =
        scores.find((s) => s.studentId === studentId) ||
        (studentClasses.has(String(exam.classId))
          ? scores.find((s) => !s.studentId && rollKeys.has(String(s.rollNo)))
          : undefined);

      if (studentRecord) {
        studentReports.push({
          examId: exam.examId,
          examName: exam.examName,
          examType: exam.examType,
          subjectScope: exam.subjectScope || "all_subjects",
          singleSubjectKey: exam.singleSubjectKey || "",
          month: exam.month,
          academicYear: exam.academicYear,
          maxMarksPerSubject: exam.maxMarksPerSubject,
          totalMaxMarks: exam.totalMaxMarks,
          subjects: exam.subjects,
          score: studentRecord,
        });
      }
    }

    res.json({
      success: true,
      studentId,
      rollNo: student.username || "",
      count: studentReports.length,
      data: studentReports,
    });
  } catch (err) {
    console.error("Error fetching student reports:", err);
    res.status(500).json({ success: false, message: err.message });
  }
});

// 9. GET /api/exam-results/:id/export-excel: marksheet + subject-wise summary in the school's format
router.get("/:id/export-excel", async (req, res) => {
  try {
    const exam = await findExam(req.params.id).lean();
    if (!exam) {
      return res.status(404).json({ success: false, message: "Exam result sheet not found" });
    }

    const subjects = exam.subjects || [];
    const wb = xlsx.utils.book_new();

    const marksheetRows = [
      [exam.examName.toUpperCase()],
      [],
      [
        "S.No.",
        "Student Name",
        "Roll No.",
        ...subjects.map((s) => `${s.name} (${s.maxMarks || exam.maxMarksPerSubject})`),
        `Total (${exam.totalMaxMarks})`,
        "Percentage",
        "DIV",
        "Result",
      ],
    ];
    for (const st of exam.studentScores || []) {
      marksheetRows.push([
        st.sNo,
        st.studentName,
        Number(st.rollNo) || st.rollNo,
        ...subjects.map((s) => (isAbsent(st, s.key) ? "AB" : Number(st.marks?.[s.key]) || 0)),
        st.totalMarks,
        st.percentage,
        st.division,
        st.result,
      ]);
    }
    xlsx.utils.book_append_sheet(wb, xlsx.utils.aoa_to_sheet(marksheetRows), "Marksheet");

    const summaryRows = [
      [`Subjectwise Result_${exam.className}${exam.section ? ` ${exam.section}` : ""}${exam.month ? ` - ${exam.month.toUpperCase()}` : ""}`],
      ["Subject", "Enrolled", "Present", "Passed", "Passed %", "Failed", "Subject Teacher"],
      ...(exam.subjectwiseSummary || []).map((sw) => [
        sw.subject,
        sw.enrolled,
        sw.present,
        sw.passed,
        sw.passPercentage,
        sw.failed,
        sw.subjectTeacher,
      ]),
      [],
      ["Enrolled", "Present", "Passed", "Passed %", "Failed", "Failed in one Subject", "Failed in two or more subjects"],
    ];
    if (exam.overallSummary) {
      const o = exam.overallSummary;
      summaryRows.push([o.enrolled, o.present, o.passed, o.passPercentage, o.failed, o.failedInOne, o.failedInTwo]);
    }
    xlsx.utils.book_append_sheet(wb, xlsx.utils.aoa_to_sheet(summaryRows), "Subjectwise Summary");

    const buffer = xlsx.write(wb, { type: "buffer", bookType: "xlsx" });
    const safeFileName = `${exam.examName.replace(/[^a-zA-Z0-9_-]/g, "_")}.xlsx`;
    res.setHeader("Content-Disposition", `attachment; filename="${safeFileName}"`);
    res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
    res.send(buffer);
  } catch (err) {
    console.error("Error exporting to Excel:", err);
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;
