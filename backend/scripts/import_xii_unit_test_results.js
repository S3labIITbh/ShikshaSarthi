const path = require("path");
const fs = require("fs");
const mongoose = require("mongoose");
const xlsx = require("xlsx");

require("dotenv").config({ path: path.join(__dirname, "../.env") });

const Student = require("../models/Student");
const Class = require("../models/Class");
const School = require("../models/School");
const ExamResult = require("../models/ExamResult");

const EXCEL_PATH = path.join(__dirname, "../../XII_2026_Result _UNIT TEST.xlsx");

async function importData() {
  const mongoUri = process.env.MONGO_URI || "mongodb://127.0.0.1:27017/app";
  console.log("Connecting to MongoDB:", mongoUri);
  await mongoose.connect(mongoUri);

  if (!fs.existsSync(EXCEL_PATH)) {
    throw new Error(`Excel file not found at ${EXCEL_PATH}`);
  }

  const wb = xlsx.readFile(EXCEL_PATH);
  console.log("Workbook sheets found:", wb.SheetNames);

  const school = await School.findOne({ schoolId: "SCH-DEMO-01" }) || await School.findOne();
  const schoolId = school ? school.schoolId : "SCH-DEMO-01";
  console.log("Target schoolId:", schoolId);

  // 1. Ensure Class XII B exists
  const classId = "CLS-12B";
  let cls = await Class.findOne({ classId });
  if (!cls) {
    cls = new Class({
      classId,
      className: "12",
      subject: "Science & Vocational (XII-B)",
      teacherId: "teacher1",
      schoolId,
      students: [],
      description: "Class XII Section B (Science: PCM / PCB with Media & Ent / Health Care)",
    });
    await cls.save();
    console.log("Created Class CLS-12B");
  } else {
    cls.className = "12";
    cls.subject = "Science & Vocational (XII-B)";
    console.log("Found existing Class CLS-12B");
  }

  // 2. Extract and create/update all 28 students
  const julySheet = wb.Sheets["JULY"];
  const julyRows = xlsx.utils.sheet_to_json(julySheet, { header: 1 });
  const rawStudentRows = julyRows.filter(
    (r) => typeof r[0] === "number" && r[1] && r[2]
  );
  console.log(`Found ${rawStudentRows.length} student rows from July sheet`);

  const studentIds = [];
  // Plain text on purpose: the Student model hashes passwords in its pre-save
  // hook. Hashing here as well made every imported account impossible to log in.
  const DEFAULT_PASSWORD = "Student@123";

  for (const row of rawStudentRows) {
    const sNo = row[0];
    const name = String(row[1]).trim();
    const rollNo = String(row[2]).trim();
    const studentId = `STU-XII-${rollNo}`;
    studentIds.push(studentId);

    // Stream determination: 12201-12210 is Maths / Media & Ent; 12301-12318 is Biology / Health Care
    const isMaths = Number(rollNo) < 12300;
    const stream = isMaths ? "Maths" : "Biology";
    const vocationalTrade = isMaths ? "Media & Entertainment" : "Health Care";

    let student = await Student.findOne({ studentId });
    if (!student) {
      student = new Student({
        studentId,
        username: rollNo,
        name,
        schoolId,
        password: DEFAULT_PASSWORD,
        must_change_password: true,
        class: "12",
        batch: "2026",
        classes: [classId],
      });
      await student.save();
      console.log(`Created student ${studentId}: ${name} (Roll: ${rollNo}, Stream: ${stream})`);
    } else {
      student.name = name;
      student.username = rollNo;
      student.class = "12";
      student.batch = "2026";
      if (!student.classes.includes(classId)) {
        student.classes.push(classId);
      }
      await student.save();
      console.log(`Updated student ${studentId}: ${name}`);
    }
  }

  // Update Class roster
  cls.students = studentIds;
  await cls.save();
  console.log(`Enrolled ${studentIds.length} students into Class CLS-12B`);

  // 3. Helper to parse Exam Sheets
  const examConfigs = [
    {
      sheetName: "JULY",
      examId: "EXAM-2026-12B-JULY",
      examName: "Class XII – Unit Test Result Sheet (July-26)",
      examType: "unit_test_1",
      month: "July",
      maxMarksPerSubject: 20,
      totalMaxMarks: 100,
      passMarks: 7,
      subjectwiseSheet: "July_Subjectwise",
    },
    {
      sheetName: "AUG",
      examId: "EXAM-2026-12B-AUG",
      examName: "Class XII – Unit Test Result Sheet (Aug-26)",
      examType: "unit_test_2",
      month: "August",
      maxMarksPerSubject: 25,
      totalMaxMarks: 125,
      passMarks: 9,
      subjectwiseSheet: "Aug Subjectwise",
    },
    {
      sheetName: "qUARTERLY",
      examId: "EXAM-2026-12B-QUARTERLY",
      examName: "Class XII – Quarterly Exam Result Sheet (Sept-26)",
      examType: "quarterly",
      month: "September",
      maxMarksPerSubject: 50,
      totalMaxMarks: 250,
      passMarks: 17,
      subjectwiseSheet: "qUARTERLY SUBJECTWISE",
    },
  ];

  for (const config of examConfigs) {
    const ws = wb.Sheets[config.sheetName];
    const rows = xlsx.utils.sheet_to_json(ws, { header: 1 });
    const studentRows = rows.filter(
      (r) => typeof r[0] === "number" && r[1] && r[2]
    );

    const studentScores = studentRows.map((r) => {
      const sNo = r[0];
      const studentName = String(r[1]).trim();
      const rollNo = String(r[2]).trim();
      const isMaths = Number(rollNo) < 12300;
      const stream = isMaths ? "Maths" : "Biology";
      const vocationalTrade = isMaths ? "Media & Entertainment" : "Health Care";

      const hindi = r[3] !== null && r[3] !== undefined && r[3] !== "" ? Number(r[3]) : 0;
      const vocational = r[4] !== null && r[4] !== undefined && r[4] !== "" ? Number(r[4]) : 0;
      const physics = r[5] !== null && r[5] !== undefined && r[5] !== "" ? Number(r[5]) : 0;
      const chemistry = r[6] !== null && r[6] !== undefined && r[6] !== "" ? Number(r[6]) : 0;
      const streamSubject = r[7] !== null && r[7] !== undefined && r[7] !== "" ? Number(r[7]) : 0;
      const english = r[8] !== null && r[8] !== undefined && r[8] !== "" ? Number(r[8]) : 0;

      // Board formula: Hindi + Vocational + Physics + Chemistry + StreamSubject
      const totalMarks = hindi + vocational + physics + chemistry + streamSubject;
      const percentage = Math.round((totalMarks / config.totalMaxMarks * 100) * 100) / 100;

      // Excel original division & result
      const rawDiv = r[11] ? String(r[11]).trim() : "";
      const rawRes = r[12] ? String(r[12]).trim().toUpperCase() : "";

      let division = rawDiv;
      if (!division || division === "null") {
        if (percentage >= 60) division = "I";
        else if (percentage >= 45) division = "II";
        else if (percentage >= 33) division = "III";
        else division = "F";
      }

      let result = "FAIL";
      if (rawRes === "P" || rawRes === "PASS") {
        result = "PASS";
      } else if (rawRes === "F" || rawRes === "FAIL") {
        result = "FAIL";
      } else {
        // Fallback pass check
        const passedCompulsory =
          hindi >= config.passMarks &&
          vocational >= config.passMarks &&
          physics >= config.passMarks &&
          chemistry >= config.passMarks &&
          streamSubject >= config.passMarks;
        result = passedCompulsory && percentage >= 33 ? "PASS" : "FAIL";
      }

      return {
        sNo,
        studentId: `STU-XII-${rollNo}`,
        rollNo,
        studentName,
        stream,
        vocationalTrade,
        marks: {
          hindi,
          vocational,
          physics,
          chemistry,
          streamSubject,
          english,
        },
        totalMarks,
        percentage,
        division,
        result,
        remarks: "",
      };
    });

    // Subjectwise summary from Excel sheet
    let subjectwiseSummary = [];
    let overallSummary = {
      enrolled: 28,
      present: 28,
      passed: 0,
      passPercentage: 0,
      failed: 0,
      failedInOne: 0,
      failedInTwo: 0,
    };

    if (wb.Sheets[config.subjectwiseSheet]) {
      const swRows = xlsx.utils.sheet_to_json(wb.Sheets[config.subjectwiseSheet], { header: 1 });
      // Rows 2-9 are subjects
      for (let i = 2; i <= 9; i++) {
        const row = swRows[i];
        if (row && row[0]) {
          subjectwiseSummary.push({
            subject: String(row[0]).trim(),
            enrolled: Number(row[1]) || 0,
            present: Number(row[2]) || 0,
            passed: Number(row[3]) || 0,
            passPercentage: Number(row[4]) || 0,
            failed: Number(row[5]) || 0,
            subjectTeacher: row[6] ? String(row[6]).trim() : "",
          });
        }
      }

      // Check footer row for overall stats
      const footerRow = swRows.find((r) => r && r[0] === 28 && typeof r[2] === "number");
      if (footerRow) {
        overallSummary = {
          enrolled: Number(footerRow[0]) || 28,
          present: Number(footerRow[1]) || 28,
          passed: Number(footerRow[2]) || 0,
          passPercentage: Number(footerRow[3]) || 0,
          failed: Number(footerRow[4]) || 0,
          failedInOne: Number(footerRow[5]) || 0,
          failedInTwo: Number(footerRow[6]) || 0,
        };
      }
    }

    const subjects = [
      {
        key: "hindi",
        name: "Hindi",
        nameHindi: "हिन्दी",
        maxMarks: config.maxMarksPerSubject,
        passMarks: config.passMarks,
        teacher: "Mrs. Kiran Sahu",
      },
      {
        key: "vocational",
        name: "Media & Entertainment / Health Care",
        nameHindi: "मीडिया एवं मनोरंजन / हेल्थ केयर",
        maxMarks: config.maxMarksPerSubject,
        passMarks: config.passMarks,
        teacher: "Mrs. Anamika / Ms Damini",
      },
      {
        key: "physics",
        name: "Physics",
        nameHindi: "भौतिक विज्ञान",
        maxMarks: config.maxMarksPerSubject,
        passMarks: config.passMarks,
        teacher: "Mrs. Sapana Soni",
      },
      {
        key: "chemistry",
        name: "Chemistry",
        nameHindi: "रसायन विज्ञान",
        maxMarks: config.maxMarksPerSubject,
        passMarks: config.passMarks,
        teacher: "Mrs. Lekha",
      },
      {
        key: "streamSubject",
        name: "Maths / Biology",
        nameHindi: "गणित / जीव विज्ञान",
        maxMarks: config.maxMarksPerSubject,
        passMarks: config.passMarks,
        teacher: "Mrs. Shilpa Gupta / Mrs. Chanchal Tikariha",
      },
      {
        key: "english",
        name: "English",
        nameHindi: "अंग्रेजी",
        maxMarks: config.maxMarksPerSubject,
        passMarks: config.passMarks,
        teacher: "Mrs. Shaily Dwivedi",
      },
    ];

    let examDoc = await ExamResult.findOne({ examId: config.examId });
    if (!examDoc) {
      examDoc = new ExamResult({
        examId: config.examId,
        schoolId,
        classId,
        className: "12",
        section: "B",
        academicYear: "2026",
        examName: config.examName,
        examType: config.examType,
        month: config.month,
        maxMarksPerSubject: config.maxMarksPerSubject,
        totalMaxMarks: config.totalMaxMarks,
        passPercentageThreshold: 33,
        subjects,
        studentScores,
        subjectwiseSummary,
        overallSummary,
        calculationFormula: "top5_board",
        status: "published",
        recordedBy: "teacher1",
      });
      await examDoc.save();
      console.log(`Created ExamResult: ${config.examName} (${studentScores.length} students)`);
    } else {
      examDoc.examName = config.examName;
      examDoc.maxMarksPerSubject = config.maxMarksPerSubject;
      examDoc.totalMaxMarks = config.totalMaxMarks;
      examDoc.subjects = subjects;
      examDoc.studentScores = studentScores;
      examDoc.subjectwiseSummary = subjectwiseSummary;
      examDoc.overallSummary = overallSummary;
      examDoc.status = "published";
      await examDoc.save();
      console.log(`Updated ExamResult: ${config.examName}`);
    }
  }

  console.log("\n All 2026 Class XII Unit Test and Quarterly Exam data imported successfully!");
  await mongoose.disconnect();
}

importData().catch((err) => {
  console.error("Import failed:", err);
  process.exit(1);
});
