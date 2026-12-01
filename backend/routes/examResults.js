const express = require("express");
const router = express.Router();
const { z } = require("zod");
const xlsx = require("xlsx");
const ExamResult = require("../models/ExamResult");
const Student = require("../models/Student");
const Class = require("../models/Class");

// Helper: Calculate single student score row
function calculateStudentScore(
  score,
  maxMarksPerSubject = 20,
  totalMaxMarks = 100,
  passMarks = 7,
  subjects = null,
  subjectScope = "all_subjects"
) {
  // 1. Single Subject Class Test evaluation
  if (subjectScope === "single_subject" || (subjects && subjects.length === 1)) {
    const singleSub = subjects && subjects.length === 1 ? subjects[0] : null;
    const subKey = singleSub ? singleSub.key : (score.singleSubjectKey || "physics");
    const rawVal = score.marks?.[subKey];
    const markVal = Number(rawVal) || 0;
    const subMax = singleSub?.maxMarks || maxMarksPerSubject || totalMaxMarks || 20;
    const subPass = singleSub?.passMarks || passMarks || Math.ceil(subMax * 0.33);

    const totalMarks = markVal;
    const percentage = subMax > 0 ? Math.round(((totalMarks / subMax) * 100) * 100) / 100 : 0;
    const isPass = markVal >= subPass && percentage >= 33;
    const result = isPass ? "PASS" : "FAIL";

    let division = "F";
    if (isPass) {
      if (percentage >= 60) division = "I";
      else if (percentage >= 45) division = "II";
      else if (percentage >= 33) division = "III";
    }

    return {
      ...score,
      marks: {
        ...(score.marks || {}),
        [subKey]: markVal,
      },
      totalMarks,
      percentage,
      division,
      result,
    };
  }

  // 2. Multi-subject Consolidated evaluation
  const marksObj = { ...(score.marks || {}) };

  // Determine subjects to evaluate
  const subMarksList = subjects && subjects.length > 0
    ? subjects.map((s) => ({
        key: s.key,
        mark: Number(marksObj[s.key]) || 0,
        passMarks: s.passMarks || passMarks || Math.ceil((s.maxMarks || maxMarksPerSubject) * 0.33),
      }))
    : [
        { key: "hindi", mark: Number(marksObj.hindi) || 0, passMarks },
        { key: "vocational", mark: Number(marksObj.vocational) || 0, passMarks },
        { key: "physics", mark: Number(marksObj.physics) || 0, passMarks },
        { key: "chemistry", mark: Number(marksObj.chemistry) || 0, passMarks },
        { key: "streamSubject", mark: Number(marksObj.streamSubject) || 0, passMarks },
        { key: "english", mark: Number(marksObj.english) || 0, passMarks },
      ];

  let totalMarks = 0;
  let passedCompulsory = true;

  // If standard 6-subject exam with vocational & streamSubject, preserve exact Chhattisgarh state board formula (D+E+F+G+H)
  if (
    subjects &&
    subjects.length === 6 &&
    subjects.some((s) => s.key === "vocational") &&
    subjects.some((s) => s.key === "streamSubject")
  ) {
    const hindi = Number(marksObj.hindi) || 0;
    const vocational = Number(marksObj.vocational) || 0;
    const physics = Number(marksObj.physics) || 0;
    const chemistry = Number(marksObj.chemistry) || 0;
    const streamSubject = Number(marksObj.streamSubject) || 0;

    totalMarks = hindi + vocational + physics + chemistry + streamSubject;
    passedCompulsory =
      hindi >= passMarks &&
      vocational >= passMarks &&
      physics >= passMarks &&
      chemistry >= passMarks &&
      streamSubject >= passMarks;
  } else {
    // Dynamic subjects (e.g. secondary Grade 9/10 or custom curricula)
    if (subMarksList.length <= 5) {
      totalMarks = subMarksList.reduce((acc, curr) => acc + curr.mark, 0);
      passedCompulsory = subMarksList.every((curr) => curr.mark >= curr.passMarks);
    } else {
      // Best 5 subjects
      const sorted = [...subMarksList].sort((a, b) => b.mark - a.mark);
      totalMarks = sorted.slice(0, 5).reduce((acc, curr) => acc + curr.mark, 0);
      passedCompulsory = subMarksList.every((curr) => curr.mark >= curr.passMarks);
    }
  }

  const percentage = totalMaxMarks > 0 ? Math.round(((totalMarks / totalMaxMarks) * 100) * 100) / 100 : 0;
  const isPass = passedCompulsory && percentage >= 33;
  const result = isPass ? "PASS" : "FAIL";

  let division = "F";
  if (isPass) {
    if (percentage >= 60) division = "I";
    else if (percentage >= 45) division = "II";
    else if (percentage >= 33) division = "III";
  }

  return {
    ...score,
    marks: marksObj,
    totalMarks,
    percentage,
    division,
    result,
  };
}

// Helper: Calculate subjectwise and overall summaries
function calculateSummaries(studentScores, subjects, maxMarksPerSubject = 20, passMarks = 7) {
  const enrolled = studentScores.length;
  const subjectwiseSummary = (subjects || []).map((sub) => {
    const key = sub.key;
    const subPassMarks = sub.passMarks || passMarks;

    let subEnrolled = 0;
    let subPresent = 0;
    let subPassed = 0;

    for (const st of studentScores) {
      // Check if student takes this subject
      if (key === "streamSubject") {
        subEnrolled++;
        const val = st.marks?.streamSubject;
        if (val !== undefined && val !== null) {
          subPresent++;
          if (Number(val) >= subPassMarks) subPassed++;
        }
      } else if (key === "vocational") {
        subEnrolled++;
        const val = st.marks?.vocational;
        if (val !== undefined && val !== null) {
          subPresent++;
          if (Number(val) >= subPassMarks) subPassed++;
        }
      } else {
        subEnrolled++;
        const val = st.marks?.[key];
        if (val !== undefined && val !== null) {
          subPresent++;
          if (Number(val) >= subPassMarks) subPassed++;
        }
      }
    }

    const subFailed = subPresent - subPassed;
    const passPercentage = subPresent > 0 ? Math.round((subPassed / subPresent) * 100) : 0;

    return {
      subject: sub.name,
      enrolled: subEnrolled,
      present: subPresent,
      passed: subPassed,
      passPercentage,
      failed: subFailed,
      subjectTeacher: sub.teacher || "",
    };
  });

  let overallPassed = 0;
  let failedInOne = 0;
  let failedInTwoOrMore = 0;

  for (const st of studentScores) {
    if (st.result === "PASS") {
      overallPassed++;
    } else {
      // Count failed subjects dynamically
      let failedSubs = 0;
      if (subjects && subjects.length > 0) {
        for (const sub of subjects) {
          const subPass = sub.passMarks || passMarks;
          if ((Number(st.marks?.[sub.key]) || 0) < subPass) {
            failedSubs++;
          }
        }
      } else {
        if ((st.marks?.hindi || 0) < passMarks) failedSubs++;
        if ((st.marks?.vocational || 0) < passMarks) failedSubs++;
        if ((st.marks?.physics || 0) < passMarks) failedSubs++;
        if ((st.marks?.chemistry || 0) < passMarks) failedSubs++;
        if ((st.marks?.streamSubject || 0) < passMarks) failedSubs++;
      }

      if (failedSubs === 1) failedInOne++;
      else if (failedSubs >= 2) failedInTwoOrMore++;
    }
  }

  const overallFailed = enrolled - overallPassed;
  const overallSummary = {
    enrolled,
    present: enrolled,
    passed: overallPassed,
    passPercentage: enrolled > 0 ? Math.round((overallPassed / enrolled) * 100) : 0,
    failed: overallFailed,
    actionNeeded: overallFailed,
    failedInOne,
    failedInTwo: failedInTwoOrMore,
  };

  return { subjectwiseSummary, overallSummary };
}

// Zod Schemas for validation
const createExamSchema = z.object({
  examName: z.string().min(1, "Exam name is required"),
  schoolId: z.string().optional().default("SCH-DEMO-01"),
  classId: z.string().min(1, "Class ID is required"),
  className: z.string().min(1, "Class Name is required"),
  section: z.string().optional().default("B"),
  academicYear: z.string().optional().default("2026"),
  examType: z
    .enum([
      "unit_test_1",
      "unit_test_2",
      "unit_test_3",
      "quarterly",
      "half_yearly",
      "pre_board",
      "annual",
      "class_test",
      "custom",
    ])
    .default("unit_test_1"),
  subjectScope: z.enum(["all_subjects", "single_subject"]).optional().default("all_subjects"),
  singleSubjectKey: z.string().optional().default(""),
  month: z.string().optional().default("July"),
  maxMarksPerSubject: z.number().positive().default(20),
  totalMaxMarks: z.number().positive().default(100),
  subjects: z
    .array(
      z.object({
        key: z.string(),
        name: z.string(),
        nameHindi: z.string().optional(),
        maxMarks: z.number(),
        passMarks: z.number().optional(),
        teacher: z.string().optional(),
      })
    )
    .optional(),
  studentScores: z.array(z.any()).optional(),
  calculationFormula: z.enum(["top5_board", "all_subjects", "custom"]).default("top5_board"),
});

const updateExamMarksSchema = z.object({
  examName: z.string().optional(),
  status: z.enum(["draft", "published", "archived"]).optional(),
  maxMarksPerSubject: z.number().optional(),
  totalMaxMarks: z.number().optional(),
  subjectScope: z.enum(["all_subjects", "single_subject"]).optional(),
  singleSubjectKey: z.string().optional(),
  subjects: z.array(z.any()).optional(),
  studentScores: z.array(z.any()).min(1, "At least one student score is required"),
});

// 1. GET /api/exam-results: List all exams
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

    const exams = await ExamResult.find(filter)
      .sort({ createdAt: -1 })
      .select("-studentScores.remarks")
      .lean();

    res.json({
      success: true,
      count: exams.length,
      data: exams,
    });
  } catch (err) {
    console.error("Error fetching exams:", err);
    res.status(500).json({ success: false, message: err.message });
  }
});

// 2. GET /api/exam-results/:id: Fetch specific exam details
router.get("/:id", async (req, res) => {
  try {
    const { id } = req.params;
    const exam = await ExamResult.findOne({
      $or: [{ examId: id }, { _id: id.match(/^[0-9a-fA-F]{24}$/) ? id : null }],
    }).lean();

    if (!exam) {
      return res.status(404).json({ success: false, message: "Exam result sheet not found" });
    }

    res.json({ success: true, data: exam });
  } catch (err) {
    console.error("Error fetching exam:", err);
    res.status(500).json({ success: false, message: err.message });
  }
});

// 3. POST /api/exam-results: Create a new exam result sheet
router.post("/", async (req, res) => {
  try {
    const validated = createExamSchema.parse(req.body);
    const examId = `EXAM-${validated.academicYear}-${validated.className}${validated.section || "A"}-${Date.now()}`;

    // If subjects not passed, set defaults
    const passMarks = Math.ceil(validated.maxMarksPerSubject * 0.33);
    const isSingleSubject = validated.subjectScope === "single_subject" || validated.examType === "class_test";
    
    let subjects = validated.subjects && validated.subjects.length > 0 ? validated.subjects : null;

    if (!subjects) {
      const isSecondary = validated.className === "9" || validated.className === "10";
      if (isSingleSubject) {
        const subKey = validated.singleSubjectKey || (isSecondary ? "science" : "physics");
        const subjectMap = {
          hindi: { name: "Hindi", nameHindi: "हिन्दी", teacher: "Mrs. Kiran Sahu" },
          english: { name: "English", nameHindi: "अंग्रेजी", teacher: "Mrs. Shaily Dwivedi" },
          mathematics: { name: "Mathematics", nameHindi: "गणित", teacher: "Mr. Rajesh Sharma" },
          science: { name: "Science", nameHindi: "विज्ञान", teacher: "Dr. Anita Deshmukh" },
          socialScience: { name: "Social Science", nameHindi: "सामाजिक विज्ञान", teacher: "Mr. Vikram Patel" },
          physics: { name: "Physics", nameHindi: "भौतिक विज्ञान", teacher: "Dr. Anita Deshmukh" },
          chemistry: { name: "Chemistry", nameHindi: "रसायन विज्ञान", teacher: "Mrs. Sunita Verma" },
          streamSubject: { name: "Maths / Biology", nameHindi: "गणित / जीव विज्ञान", teacher: "Dr. Alok Joshi" },
          vocational: { name: "Vocational & IT", nameHindi: "व्यावसायिक शिक्षा", teacher: "Ms. Damini Chandrakar" },
        };
        const subInfo = subjectMap[subKey] || { name: subKey.toUpperCase(), nameHindi: "", teacher: "Faculty Teacher" };
        subjects = [
          {
            key: subKey,
            name: subInfo.name,
            nameHindi: subInfo.nameHindi,
            maxMarks: validated.maxMarksPerSubject,
            passMarks,
            teacher: subInfo.teacher,
          },
        ];
      } else if (isSecondary) {
        subjects = [
          { key: "hindi", name: "Hindi", nameHindi: "हिन्दी", maxMarks: validated.maxMarksPerSubject, passMarks, teacher: "Mrs. Kiran Sahu" },
          { key: "english", name: "English", nameHindi: "अंग्रेजी", maxMarks: validated.maxMarksPerSubject, passMarks, teacher: "Mrs. Shaily Dwivedi" },
          { key: "mathematics", name: "Mathematics", nameHindi: "गणित", maxMarks: validated.maxMarksPerSubject, passMarks, teacher: "Mr. Rajesh Sharma" },
          { key: "science", name: "Science", nameHindi: "विज्ञान", maxMarks: validated.maxMarksPerSubject, passMarks, teacher: "Dr. Anita Deshmukh" },
          { key: "socialScience", name: "Social Science", nameHindi: "सामाजिक विज्ञान", maxMarks: validated.maxMarksPerSubject, passMarks, teacher: "Mr. Vikram Patel" },
        ];
      } else {
        subjects = [
          {
            key: "hindi",
            name: "Hindi",
            nameHindi: "हिन्दी",
            maxMarks: validated.maxMarksPerSubject,
            passMarks,
            teacher: "Mrs. Kiran Sahu",
          },
          {
            key: "vocational",
            name: "Media & Entertainment / Health Care",
            nameHindi: "मीडिया एवं मनोरंजन / हेल्थ केयर",
            maxMarks: validated.maxMarksPerSubject,
            passMarks,
            teacher: "Ms. Damini Chandrakar",
          },
          {
            key: "physics",
            name: "Physics",
            nameHindi: "भौतिक विज्ञान",
            maxMarks: validated.maxMarksPerSubject,
            passMarks,
            teacher: "Dr. Anita Deshmukh",
          },
          {
            key: "chemistry",
            name: "Chemistry",
            nameHindi: "रसायन विज्ञान",
            maxMarks: validated.maxMarksPerSubject,
            passMarks,
            teacher: "Mrs. Sunita Verma",
          },
          {
            key: "streamSubject",
            name: "Maths / Biology",
            nameHindi: "गणित / जीव विज्ञान",
            maxMarks: validated.maxMarksPerSubject,
            passMarks,
            teacher: "Dr. Alok Joshi",
          },
          {
            key: "english",
            name: "English",
            nameHindi: "अंग्रेजी",
            maxMarks: validated.maxMarksPerSubject,
            passMarks,
            teacher: "Mrs. Shaily Dwivedi",
          },
        ];
      }
    }

    const effectiveTotalMax = isSingleSubject
      ? validated.maxMarksPerSubject
      : (validated.totalMaxMarks || validated.maxMarksPerSubject * (subjects ? Math.min(subjects.length, 5) : 5));

    // If studentScores not provided, auto-populate from Class
    let studentScores = validated.studentScores;
    if (!studentScores || studentScores.length === 0) {
      const cls = await Class.findOne({ classId: validated.classId }).lean();
      if (cls && cls.students && cls.students.length > 0) {
        const studentDocs = await Student.find({
          studentId: { $in: cls.students },
        }).lean();

        studentScores = studentDocs.map((st, idx) => {
          const roll = st.metadata?.rollNo || st.username || st.studentId.replace(/\D/g, "") || `${idx + 1}`;
          const isMaths = st.metadata?.stream === "Maths" || (Number(roll) < 12300 && Number(roll) >= 12200);
          const stream = st.metadata?.stream || (isMaths ? "Maths" : "General");
          const trade = st.metadata?.vocationalTrade || (isMaths ? "Information Technology" : "Health Care");
          
          const initialMarks = {};
          if (subjects) {
            subjects.forEach((sub) => {
              initialMarks[sub.key] = 0;
            });
          }

          return {
            sNo: idx + 1,
            studentId: st.studentId,
            rollNo: roll,
            studentName: st.name,
            stream,
            vocationalTrade: trade,
            marks: initialMarks,
            totalMarks: 0,
            percentage: 0,
            division: "F",
            result: "FAIL",
            remarks: "",
          };
        });
      } else {
        studentScores = [];
      }
    } else {
      // Calculate each student score
      studentScores = studentScores.map((s, idx) =>
        calculateStudentScore(
          { ...s, sNo: s.sNo || idx + 1 },
          validated.maxMarksPerSubject,
          effectiveTotalMax,
          passMarks,
          subjects,
          isSingleSubject ? "single_subject" : "all_subjects"
        )
      );
    }

    const { subjectwiseSummary, overallSummary } = calculateSummaries(
      studentScores,
      subjects,
      validated.maxMarksPerSubject,
      passMarks
    );

    const examDoc = new ExamResult({
      examId,
      schoolId: validated.schoolId,
      classId: validated.classId,
      className: validated.className,
      section: validated.section,
      academicYear: validated.academicYear,
      examName: validated.examName,
      examType: validated.examType,
      subjectScope: isSingleSubject ? "single_subject" : "all_subjects",
      singleSubjectKey: isSingleSubject ? (validated.singleSubjectKey || subjects[0]?.key || "physics") : "",
      month: validated.month,
      maxMarksPerSubject: validated.maxMarksPerSubject,
      totalMaxMarks: effectiveTotalMax,
      passPercentageThreshold: 33,
      subjects,
      studentScores,
      subjectwiseSummary,
      overallSummary,
      calculationFormula: validated.calculationFormula,
      status: "published",
      recordedBy: req.user ? req.user.username : "teacher1",
    });

    await examDoc.save();
    res.status(201).json({ success: true, data: examDoc });
  } catch (err) {
    if (err instanceof z.ZodError) {
      return res.status(400).json({ success: false, errors: err.errors });
    }
    console.error("Error creating exam:", err);
    res.status(500).json({ success: false, message: err.message });
  }
});

// 4. PUT /api/exam-results/:id: Update marks sheet
router.put("/:id", async (req, res) => {
  try {
    const { id } = req.params;
    const validated = updateExamMarksSchema.parse(req.body);

    const exam = await ExamResult.findOne({
      $or: [{ examId: id }, { _id: id.match(/^[0-9a-fA-F]{24}$/) ? id : null }],
    });

    if (!exam) {
      return res.status(404).json({ success: false, message: "Exam result sheet not found" });
    }

    if (validated.examName) exam.examName = validated.examName;
    if (validated.status) exam.status = validated.status;
    if (validated.maxMarksPerSubject) exam.maxMarksPerSubject = validated.maxMarksPerSubject;
    if (validated.totalMaxMarks) exam.totalMaxMarks = validated.totalMaxMarks;
    if (validated.subjectScope) exam.subjectScope = validated.subjectScope;
    if (validated.singleSubjectKey) exam.singleSubjectKey = validated.singleSubjectKey;
    if (validated.subjects) exam.subjects = validated.subjects;

    const passMarks = Math.ceil(exam.maxMarksPerSubject * 0.33);
    const isSingle = exam.subjectScope === "single_subject" || exam.subjects?.length === 1;

    // Recompute every student score
    const updatedScores = validated.studentScores.map((s, idx) =>
      calculateStudentScore(
        { ...s, sNo: s.sNo || idx + 1 },
        exam.maxMarksPerSubject,
        exam.totalMaxMarks,
        passMarks,
        exam.subjects,
        isSingle ? "single_subject" : "all_subjects"
      )
    );

    exam.studentScores = updatedScores;

    // Recalculate summaries
    const { subjectwiseSummary, overallSummary } = calculateSummaries(
      updatedScores,
      exam.subjects,
      exam.maxMarksPerSubject,
      passMarks
    );

    exam.subjectwiseSummary = subjectwiseSummary;
    exam.overallSummary = overallSummary;
    exam.updatedAt = new Date();

    await exam.save();

    res.json({
      success: true,
      message: "Marksheet updated and recalculated successfully",
      data: exam,
    });
  } catch (err) {
    if (err instanceof z.ZodError) {
      return res.status(400).json({ success: false, errors: err.errors });
    }
    console.error("Error updating exam marks:", err);
    res.status(500).json({ success: false, message: err.message });
  }
});

// 5. POST /api/exam-results/:id/students: Add a student to exam
router.post("/:id/students", async (req, res) => {
  try {
    const { id } = req.params;
    const { rollNo, studentName, stream, vocationalTrade, marks } = req.body;

    if (!rollNo || !studentName) {
      return res.status(400).json({ success: false, message: "Roll number and student name are required" });
    }

    const exam = await ExamResult.findOne({
      $or: [{ examId: id }, { _id: id.match(/^[0-9a-fA-F]{24}$/) ? id : null }],
    });

    if (!exam) {
      return res.status(404).json({ success: false, message: "Exam result sheet not found" });
    }

    // Check if roll number already in exam
    const exists = exam.studentScores.some((s) => String(s.rollNo) === String(rollNo));
    if (exists) {
      return res.status(400).json({ success: false, message: "Student with this roll number already exists in marksheet" });
    }

    const passMarks = Math.ceil(exam.maxMarksPerSubject * 0.33);
    const newStudent = calculateStudentScore(
      {
        sNo: exam.studentScores.length + 1,
        studentId: `STU-XII-${rollNo}`,
        rollNo: String(rollNo),
        studentName,
        stream: stream || (Number(rollNo) < 12300 ? "Maths" : "Biology"),
        vocationalTrade: vocationalTrade || (Number(rollNo) < 12300 ? "Media & Entertainment" : "Health Care"),
        marks: marks || {
          hindi: 0,
          vocational: 0,
          physics: 0,
          chemistry: 0,
          streamSubject: 0,
          english: 0,
        },
      },
      exam.maxMarksPerSubject,
      exam.totalMaxMarks,
      passMarks
    );

    exam.studentScores.push(newStudent);

    // Recalculate summaries
    const { subjectwiseSummary, overallSummary } = calculateSummaries(
      exam.studentScores,
      exam.subjects,
      exam.maxMarksPerSubject,
      passMarks
    );
    exam.subjectwiseSummary = subjectwiseSummary;
    exam.overallSummary = overallSummary;

    await exam.save();
    res.status(201).json({ success: true, data: exam });
  } catch (err) {
    console.error("Error adding student to exam:", err);
    res.status(500).json({ success: false, message: err.message });
  }
});

// 6. DELETE /api/exam-results/:id/students/:rollNo: Remove student from exam
router.delete("/:id/students/:rollNo", async (req, res) => {
  try {
    const { id, rollNo } = req.params;
    const exam = await ExamResult.findOne({
      $or: [{ examId: id }, { _id: id.match(/^[0-9a-fA-F]{24}$/) ? id : null }],
    });

    if (!exam) {
      return res.status(404).json({ success: false, message: "Exam result sheet not found" });
    }

    exam.studentScores = exam.studentScores.filter((s) => String(s.rollNo) !== String(rollNo));
    // Re-index sNo
    exam.studentScores.forEach((s, idx) => {
      s.sNo = idx + 1;
    });

    const passMarks = Math.ceil(exam.maxMarksPerSubject * 0.33);
    const { subjectwiseSummary, overallSummary } = calculateSummaries(
      exam.studentScores,
      exam.subjects,
      exam.maxMarksPerSubject,
      passMarks
    );
    exam.subjectwiseSummary = subjectwiseSummary;
    exam.overallSummary = overallSummary;

    await exam.save();
    res.json({ success: true, message: "Student removed from marksheet", data: exam });
  } catch (err) {
    console.error("Error removing student:", err);
    res.status(500).json({ success: false, message: err.message });
  }
});

// 7. DELETE /api/exam-results/:id: Delete exam sheet
router.delete("/:id", async (req, res) => {
  try {
    const { id } = req.params;
    const deleted = await ExamResult.findOneAndDelete({
      $or: [{ examId: id }, { _id: id.match(/^[0-9a-fA-F]{24}$/) ? id : null }],
    });

    if (!deleted) {
      return res.status(404).json({ success: false, message: "Exam result sheet not found" });
    }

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

// 9. GET /api/exam-results/:id/export-excel: Download exact Excel sheet
router.get("/:id/export-excel", async (req, res) => {
  try {
    const { id } = req.params;
    const exam = await ExamResult.findOne({
      $or: [{ examId: id }, { _id: id.match(/^[0-9a-fA-F]{24}$/) ? id : null }],
    }).lean();

    if (!exam) {
      return res.status(404).json({ success: false, message: "Exam result sheet not found" });
    }

    // Build Marksheet Sheet
    const wb = xlsx.utils.book_new();

    const marksheetRows = [];
    marksheetRows.push([`                                     ${exam.examName.toUpperCase()}`]);
    marksheetRows.push([]);
    marksheetRows.push([
      "S.No.",
      "Student Name",
      "Roll No. ",
      `Hindi (${exam.maxMarksPerSubject})`,
      `Media & Entertainment / Health Care (${exam.maxMarksPerSubject})`,
      `Physics (${exam.maxMarksPerSubject})`,
      `Chemistry (${exam.maxMarksPerSubject})`,
      `Maths / Biology (${exam.maxMarksPerSubject})`,
      `English (${exam.maxMarksPerSubject})`,
      `Total (${exam.totalMaxMarks})`,
      "Percentage",
      "DIV",
      "Result",
    ]);

    for (const st of exam.studentScores) {
      marksheetRows.push([
        st.sNo,
        st.studentName,
        Number(st.rollNo) || st.rollNo,
        st.marks?.hindi || 0,
        st.marks?.vocational || 0,
        st.marks?.physics || 0,
        st.marks?.chemistry || 0,
        st.marks?.streamSubject || 0,
        st.marks?.english || 0,
        st.totalMarks,
        st.percentage,
        st.division,
        st.result,
      ]);
    }

    const wsMarksheet = xlsx.utils.aoa_to_sheet(marksheetRows);
    xlsx.utils.book_append_sheet(wb, wsMarksheet, "Marksheet");

    // Build Subjectwise Summary Sheet
    const summaryRows = [];
    summaryRows.push([`Subjectwise Result_${exam.className} ${exam.section} - ${exam.month.toUpperCase()}`]);
    summaryRows.push(["Subject", "Enrolled", "Present", "Passed", "Passed %", "Failed", "Subject Teacher"]);

    for (const sw of exam.subjectwiseSummary || []) {
      summaryRows.push([
        sw.subject,
        sw.enrolled,
        sw.present,
        sw.passed,
        sw.passPercentage,
        sw.failed,
        sw.subjectTeacher,
      ]);
    }

    summaryRows.push([]);
    summaryRows.push([
      "Enrolled",
      "Present",
      "Passed",
      "Passed %",
      "Failed",
      "Failed in one Subject",
      "Failed in two subjects",
    ]);
    if (exam.overallSummary) {
      summaryRows.push([
        exam.overallSummary.enrolled,
        exam.overallSummary.present,
        exam.overallSummary.passed,
        exam.overallSummary.passPercentage,
        exam.overallSummary.failed,
        exam.overallSummary.failedInOne,
        exam.overallSummary.failedInTwo,
      ]);
    }

    const wsSummary = xlsx.utils.aoa_to_sheet(summaryRows);
    xlsx.utils.book_append_sheet(wb, wsSummary, "Subjectwise Summary");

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
