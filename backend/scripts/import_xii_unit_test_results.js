const path = require("path");
const fs = require("fs");
const mongoose = require("mongoose");
const xlsx = require("xlsx");

require("dotenv").config({ path: path.join(__dirname, "../.env") });

const Student = require("../models/Student");
const Class = require("../models/Class");
const School = require("../models/School");
const ExamResult = require("../models/ExamResult");
const { calculateStudentScore, calculateSummaries } = require("../utils/examCalculations");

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
        metadata: { rollNo, stream, vocationalTrade },
      });
      await student.save();
      console.log(`Created student ${studentId}: ${name} (Roll: ${rollNo}, Stream: ${stream})`);
    } else {
      student.name = name;
      student.username = rollNo;
      student.class = "12";
      student.batch = "2026";
      student.metadata = { ...(student.metadata || {}), rollNo, stream, vocationalTrade };
      student.markModified("metadata");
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

    // Subject teachers as printed on the school's subject-wise sheets.
    const subjectDefs = [
      ["hindi", "Hindi", "हिन्दी", "Mrs. Kiran Sahu"],
      ["vocational", "Media & Entertainment / Health Care", "मीडिया एवं मनोरंजन / हेल्थ केयर", "Mrs. Anamika / Ms Damini"],
      ["physics", "Physics", "भौतिक विज्ञान", "Mrs. Sapana Soni"],
      ["chemistry", "Chemistry", "रसायन विज्ञान", "Mrs. Lekha"],
      ["streamSubject", "Maths / Biology", "गणित / जीव विज्ञान", "Mrs. Shilpa Gupta / Mrs. Chanchal Tikariha"],
      ["english", "English", "अंग्रेजी", "Mrs. Shaily Dwivedi"],
    ];
    const subjects = subjectDefs.map(([key, name, nameHindi, teacher]) => ({
      key, name, nameHindi, maxMarks: config.maxMarksPerSubject, passMarks: config.passMarks, teacher,
    }));
    const markKeys = subjects.map((s) => s.key); // Excel columns D..I in this order

    const excelResults = {};
    const rawScores = studentRows.map((r) => {
      const rollNo = String(r[2]).trim();
      // Section B convention: rolls 122xx = Maths + Media & Entertainment, 123xx = Biology + Health Care.
      const isMaths = Number(rollNo) < 12300;
      const rawRes = r[12] ? String(r[12]).trim().toUpperCase() : "";
      excelResults[rollNo] = rawRes.startsWith("P") ? "PASS" : rawRes.startsWith("F") ? "FAIL" : "";
      return {
        studentId: `STU-XII-${rollNo}`,
        rollNo,
        studentName: String(r[1]).trim(),
        stream: isMaths ? "Maths" : "Biology",
        vocationalTrade: isMaths ? "Media & Entertainment" : "Health Care",
        marks: Object.fromEntries(markKeys.map((k, i) => [k, r[3 + i] === "" || r[3 + i] == null ? null : Number(r[3 + i])])),
        remarks: "",
      };
    });

    // Excel subject-wise summary (used for row names/teachers and to detect absences).
    const excelSummary = [];
    let excelOverall = null;
    if (wb.Sheets[config.subjectwiseSheet]) {
      const swRows = xlsx.utils.sheet_to_json(wb.Sheets[config.subjectwiseSheet], { header: 1 });
      for (let i = 2; i <= 9; i++) {
        const row = swRows[i];
        if (row && row[0] && typeof row[1] === "number") {
          excelSummary.push({
            subject: String(row[0]).trim(), enrolled: row[1], present: row[2], passed: row[3],
            passPercentage: row[4], failed: row[5], subjectTeacher: row[6] ? String(row[6]).trim() : "",
          });
        }
      }
      const footer = swRows.find((r) => r && typeof r[0] === "number" && typeof r[2] === "number" && r[0] === rawScores.length);
      if (footer) excelOverall = { enrolled: footer[0], present: footer[1], passed: footer[2], failedInOne: footer[5], failedInTwo: footer[6] };
    }

    // The sheets record an absent student as 0 and count them as not present. Treat those
    // zeros as absences only when the count matches the sheet's (enrolled - present) exactly.
    const groupMembers = (name) => {
      const n = name.toLowerCase();
      if (n.startsWith("math")) return { key: "streamSubject", rows: rawScores.filter((x) => x.stream === "Maths") };
      if (n.startsWith("bio")) return { key: "streamSubject", rows: rawScores.filter((x) => x.stream === "Biology") };
      if (n.startsWith("media")) return { key: "vocational", rows: rawScores.filter((x) => x.vocationalTrade === "Media & Entertainment") };
      if (n.startsWith("health")) return { key: "vocational", rows: rawScores.filter((x) => x.vocationalTrade === "Health Care") };
      const sub = subjects.find((s) => s.name.toLowerCase().startsWith(n.split(" ")[0]));
      return sub ? { key: sub.key, rows: rawScores } : null;
    };
    for (const row of excelSummary) {
      const absentCount = row.enrolled - row.present;
      if (absentCount <= 0) continue;
      const g = groupMembers(row.subject);
      if (!g) continue;
      const zeros = g.rows.filter((x) => x.marks[g.key] === 0);
      if (zeros.length === absentCount) {
        zeros.forEach((x) => { x.marks[g.key] = null; });
      } else {
        console.warn(`  ! ${config.sheetName} ${row.subject}: sheet says ${absentCount} absent but ${zeros.length} zero marks; left as 0`);
      }
    }

    const calcInput = { subjects, maxMarksPerSubject: config.maxMarksPerSubject, totalMaxMarks: config.totalMaxMarks, subjectScope: "all_subjects" };
    const studentScores = rawScores.map((row, idx) => calculateStudentScore({ ...row, sNo: idx + 1 }, calcInput));
    const { subjectwiseSummary, overallSummary } = calculateSummaries(studentScores, subjects, config.maxMarksPerSubject, excelSummary);

    // Report (do not hide) any place the calculation disagrees with the sheet.
    for (const st of studentScores) {
      const x = excelResults[st.rollNo];
      if (x && x !== st.result) console.warn(`  ! ${config.sheetName} roll ${st.rollNo}: sheet says ${x}, calculated ${st.result}`);
    }
    for (const row of excelSummary) {
      const mine = subjectwiseSummary.find((m) => m.subject === row.subject);
      const diff = ["enrolled", "present", "passed", "passPercentage", "failed"].filter((k) => mine && mine[k] !== row[k]);
      if (!mine || diff.length) {
        console.warn(`  ! ${config.sheetName} summary ${row.subject}: ${mine ? diff.map((k) => `${k} sheet=${row[k]} calculated=${mine[k]}`).join(", ") : "no matching row"}`);
      }
    }
    if (excelOverall) {
      const diff = Object.keys(excelOverall).filter((k) => excelOverall[k] !== overallSummary[k]);
      if (diff.length) console.warn(`  ! ${config.sheetName} overall: ${diff.map((k) => `${k} sheet=${excelOverall[k]} calculated=${overallSummary[k]}`).join(", ")}`);
    }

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
        recordedBy: "excel-import",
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
