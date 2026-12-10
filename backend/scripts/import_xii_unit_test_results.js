const path = require("path");
const fs = require("fs");
const { randomBytes } = require("node:crypto");
const mongoose = require("mongoose");
const xlsx = require("xlsx");

require("dotenv").config({ path: path.join(__dirname, "../.env") });
mongoose.plugin(require("../utils/syncMetadataPlugin"));

const Student = require("../models/Student");
const Class = require("../models/Class");
const School = require("../models/School");
const ExamResult = require("../models/ExamResult");
const { calculateStudentScore, calculateSummaries } = require("../utils/examCalculations");

const { getMongoUri } = require("../config/appConfig");

function sheetStudentRows(sheet) {
  return xlsx.utils.sheet_to_json(sheet, { header: 1 }).filter(
    (row) => typeof row[0] === "number" && row[1] && row[2]
  );
}

function readMark(value) {
  if (value == null || ["", "AB", "ABSENT"].includes(String(value).trim().toUpperCase())) return null;
  return Number(value);
}

async function importData() {
  const [workbookPath, schoolId, classId, ...flags] = process.argv.slice(2);
  const credentialsPath = process.env.IMPORT_CREDENTIALS_FILE;
  const publish = flags.includes("--publish-reviewed");
  if (!workbookPath || !schoolId || !classId || flags.some((flag) => flag !== "--publish-reviewed")) {
    throw new Error("Usage: pass <workbook> <schoolId> <classId> [--publish-reviewed]");
  }
  if (!fs.existsSync(workbookPath)) throw new Error("Workbook file not found");
  const wb = xlsx.readFile(workbookPath);
  const requiredSheets = ["JULY", "AUG", "qUARTERLY"];
  if (!requiredSheets.every((sheet) => wb.Sheets[sheet])) {
    throw new Error(`Workbook must contain sheets: ${requiredSheets.join(", ")}`);
  }

  const rowsBySheet = Object.fromEntries(requiredSheets.map((name) => [name, sheetStudentRows(wb.Sheets[name])]));
  const rawStudentRows = rowsBySheet.JULY;
  const julyRolls = new Set(rawStudentRows.map((row) => String(row[2]).trim()));
  if (!julyRolls.size || julyRolls.size !== rawStudentRows.length) {
    throw new Error("The July roster must contain unique, nonempty rolls");
  }
  for (const [name, max] of [["JULY", 20], ["AUG", 25], ["qUARTERLY", 50]]) {
    const rows = rowsBySheet[name];
    const rolls = new Set(rows.map((row) => String(row[2]).trim()));
    if (!rows.length || rolls.size !== rows.length || [...rolls].some((roll) => !julyRolls.has(roll))) {
      throw new Error(`${name} has missing, duplicate, or unrecognized roster entries`);
    }
    if (rows.some((row) => Array.from({ length: 6 }, (_, i) => readMark(row[3 + i]))
      .some((mark) => mark !== null && (!Number.isFinite(mark) || mark < 0 || mark > max)))) {
      throw new Error(`${name} contains invalid subject marks`);
    }
  }

  await mongoose.connect(getMongoUri().mongoUri);
  if (!await School.exists({ schoolId })) throw new Error("Target school not found");
  const cls = await Class.findOne({ classId, schoolId });
  if (!cls || cls.className !== "12") throw new Error("Select an existing Class XII in the target school");

  console.log(`Found ${rawStudentRows.length} student rows from July sheet`);
  const studentIdByRoll = new Map();
  const roster = await Promise.all(rawStudentRows.map(async (row) => {
    const name = String(row[1]).trim();
    const rollNo = String(row[2]).trim();
    const stableId = `${classId}-${rollNo}`;
    const existing = await Student.findOne({
      schoolId,
      $or: [{ studentId: stableId }, {
        classes: classId,
        $or: [{ studentId: `STU-XII-${rollNo}` }, { username: rollNo }, { "metadata.rollNo": rollNo }],
      }],
    });
    const isMaths = Number(rollNo) < 12300;
    const stream = isMaths ? "Maths" : "Biology";
    const vocationalTrade = isMaths ? "Media & Entertainment" : "Health Care";
    const studentId = existing?.studentId || stableId;
    studentIdByRoll.set(rollNo, studentId);
    return { name, rollNo, stream, vocationalTrade, studentId, existing };
  }));

  const newAccounts = roster.filter((row) => !row.existing).map((row) => ({
    studentId: row.studentId, temporaryPassword: randomBytes(18).toString("base64url"),
  }));
  if (newAccounts.length) {
    if (!credentialsPath) {
      throw new Error("Set IMPORT_CREDENTIALS_FILE to a new private file to create student accounts");
    }
    fs.writeFileSync(credentialsPath, JSON.stringify(newAccounts, null, 2) + "\n", { flag: "wx", mode: 0o600 });
  }
  const passwords = new Map(newAccounts.map((account) => [account.studentId, account.temporaryPassword]));
  const studentIds = roster.map((row) => row.studentId);
  for (const { name, rollNo, stream, vocationalTrade, studentId, existing } of roster) {
    const student = existing || new Student({
      studentId, schoolId, password: passwords.get(studentId), must_change_password: true,
    });
    student.name = name;
    student.username ||= rollNo;
    student.class = "12";
    student.batch = "2026";
    student.metadata = { ...(student.metadata || {}), rollNo, stream, vocationalTrade };
    student.markModified("metadata");
    student.classes.addToSet(classId);
    await student.save();
  }

  // Update Class roster
  cls.students.addToSet(...studentIds);
  await cls.save();
  console.log(`Enrolled ${studentIds.length} students into class ${classId}`);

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
    const studentRows = rowsBySheet[config.sheetName];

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
        studentId: studentIdByRoll.get(rollNo),
        rollNo,
        studentName: String(r[1]).trim(),
        stream: isMaths ? "Maths" : "Biology",
        vocationalTrade: isMaths ? "Media & Entertainment" : "Health Care",
        marks: Object.fromEntries(markKeys.map((k, i) => [k, readMark(r[3 + i])])),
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

    const sourceExamId = `IMPORT-${classId}-${config.examId}`;
    let examDoc = await ExamResult.findOne({
      schoolId, classId, examId: { $in: [sourceExamId, config.examId] },
    });
    if (!examDoc) {
      examDoc = new ExamResult({
        examId: sourceExamId,
        schoolId,
        classId,
        className: "12",
        section: cls.section || "",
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
        status: publish ? "published" : "draft",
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
      examDoc.status = publish ? "published" : "draft";
      await examDoc.save();
      console.log(`Updated ExamResult: ${config.examName}`);
    }
  }

  console.log(publish ? "\nReviewed results published." : "\nResults staged as drafts for school review.");
  await mongoose.disconnect();
}

importData().catch((err) => {
  console.error("Import failed:", err);
  process.exitCode = 1;
  return mongoose.disconnect();
});
