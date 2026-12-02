// Safety guard: this script deletes and regenerates simulated students, marks and attendance.
// It must never run against a real school database by accident.
if (!process.argv.includes("--demo-data")) {
  console.error("Refusing to run: this script deletes and regenerates simulated students, marks and attendance.\n" +
    "Only use it on a test/demo database, then re-run with --demo-data");
  process.exit(1);
}

const path = require('path');
const mongoose = require('mongoose');
const bcrypt = require('bcrypt');

require('dotenv').config({ path: path.join(__dirname, '../.env') });

const Student = require('../models/Student');
const Class = require('../models/Class');
const School = require('../models/School');
const ExamResult = require('../models/ExamResult');
const Attendance = require('../models/Attendance');
const Teacher = require('../models/Teacher');

// 30 Fresh Simulated Students with realistic names
const SIMULATED_STUDENTS = [
  { rollNo: '12101', name: 'Aarav Nambiar', stream: 'Maths', trade: 'Media & Entertainment', targetTier: 'high', attRate: 94 },
  { rollNo: '12102', name: 'Bhavna Kulkarni', stream: 'Maths', trade: 'Media & Entertainment', targetTier: 'high', attRate: 92 },
  { rollNo: '12103', name: 'Chirag Sen', stream: 'Maths', trade: 'Media & Entertainment', targetTier: 'medium', attRate: 85 },
  { rollNo: '12104', name: 'Devika Nair', stream: 'Maths', trade: 'Media & Entertainment', targetTier: 'medium', attRate: 82 },
  { rollNo: '12105', name: 'Esha Saxena', stream: 'Maths', trade: 'Media & Entertainment', targetTier: 'high', attRate: 96 },
  { rollNo: '12106', name: 'Farhan Ali', stream: 'Maths', trade: 'Media & Entertainment', targetTier: 'low', attRate: 64 },
  { rollNo: '12107', name: 'Gaurav Mishra', stream: 'Maths', trade: 'Media & Entertainment', targetTier: 'medium', attRate: 88 },
  { rollNo: '12108', name: 'Harini Iyer', stream: 'Maths', trade: 'Media & Entertainment', targetTier: 'high', attRate: 95 },
  { rollNo: '12109', name: 'Ishaan Joshi', stream: 'Maths', trade: 'Media & Entertainment', targetTier: 'low', attRate: 58 },
  { rollNo: '12110', name: 'Jyoti Rathore', stream: 'Maths', trade: 'Media & Entertainment', targetTier: 'medium', attRate: 81 },
  { rollNo: '12111', name: 'Kabir Mehra', stream: 'Maths', trade: 'Media & Entertainment', targetTier: 'high', attRate: 90 },
  { rollNo: '12112', name: 'Lavanya Rao', stream: 'Maths', trade: 'Media & Entertainment', targetTier: 'medium', attRate: 86 },
  { rollNo: '12113', name: 'Manan Chopra', stream: 'Maths', trade: 'Media & Entertainment', targetTier: 'low', attRate: 62 },
  { rollNo: '12114', name: 'Navya Pillai', stream: 'Maths', trade: 'Media & Entertainment', targetTier: 'high', attRate: 93 },
  { rollNo: '12115', name: 'Omkar Shinde', stream: 'Maths', trade: 'Media & Entertainment', targetTier: 'medium', attRate: 84 },
  
  { rollNo: '12116', name: 'Payal Chawla', stream: 'Biology', trade: 'Health Care', targetTier: 'high', attRate: 91 },
  { rollNo: '12117', name: 'Rishabh Tiwari', stream: 'Biology', trade: 'Health Care', targetTier: 'medium', attRate: 79 },
  { rollNo: '12118', name: 'Saanvi Das', stream: 'Biology', trade: 'Health Care', targetTier: 'high', attRate: 97 },
  { rollNo: '12119', name: 'Tanmay Bhatia', stream: 'Biology', trade: 'Health Care', targetTier: 'low', attRate: 60 },
  { rollNo: '12120', name: 'Utkarsh Shukla', stream: 'Biology', trade: 'Health Care', targetTier: 'medium', attRate: 83 },
  { rollNo: '12121', name: 'Vaishnavi Patil', stream: 'Biology', trade: 'Health Care', targetTier: 'high', attRate: 94 },
  { rollNo: '12122', name: 'Yash Deshmukh', stream: 'Biology', trade: 'Health Care', targetTier: 'medium', attRate: 80 },
  { rollNo: '12123', name: 'Zainab Khan', stream: 'Biology', trade: 'Health Care', targetTier: 'high', attRate: 92 },
  { rollNo: '12124', name: 'Aniket Roy', stream: 'Biology', trade: 'Health Care', targetTier: 'low', attRate: 65 },
  { rollNo: '12125', name: 'Deepa Ghosh', stream: 'Biology', trade: 'Health Care', targetTier: 'medium', attRate: 87 },
  { rollNo: '12126', name: 'Jayesh Jain', stream: 'Biology', trade: 'Health Care', targetTier: 'high', attRate: 89 },
  { rollNo: '12127', name: 'Kriti Mittal', stream: 'Biology', trade: 'Health Care', targetTier: 'medium', attRate: 84 },
  { rollNo: '12128', name: 'Lakshya Yadav', stream: 'Biology', trade: 'Health Care', targetTier: 'low', attRate: 55 },
  { rollNo: '12129', name: 'Mohit Bisen', stream: 'Biology', trade: 'Health Care', targetTier: 'medium', attRate: 85 },
  { rollNo: '12130', name: 'Nandini Sen', stream: 'Biology', trade: 'Health Care', targetTier: 'high', attRate: 96 },
];

function generateMarks(maxPerSubject, targetTier) {
  let minPct = 0.65;
  let maxPct = 0.95;
  if (targetTier === 'medium') {
    minPct = 0.40;
    maxPct = 0.65;
  } else if (targetTier === 'low') {
    minPct = 0.15;
    maxPct = 0.38;
  }

  const genScore = (subjectFactor = 1.0) => {
    const rawPct = (minPct + Math.random() * (maxPct - minPct)) * subjectFactor;
    const clampedPct = Math.max(0.05, Math.min(0.98, rawPct));
    return Math.round(clampedPct * maxPerSubject);
  };

  return {
    hindi: genScore(1.05),
    vocational: genScore(1.10),
    physics: genScore(0.85),
    chemistry: genScore(0.90),
    streamSubject: genScore(0.92),
    english: genScore(1.00),
  };
}

function calculateScoreMeta(marks, maxPerSubject, totalMaxMarks = 100) {
  const scoresArr = [
    marks.hindi || 0,
    marks.vocational || 0,
    marks.physics || 0,
    marks.chemistry || 0,
    marks.streamSubject || 0,
    marks.english || 0,
  ];

  // Top 5 subjects rule (Chhattisgarh state board convention)
  scoresArr.sort((a, b) => b - a);
  const totalMarks = scoresArr.slice(0, 5).reduce((sum, v) => sum + v, 0);
  const percentage = Math.round((totalMarks / totalMaxMarks) * 1000) / 10;
  
  const passMarksPerSubject = Math.ceil(maxPerSubject * 0.33);
  const failingSubjects = Object.entries(marks).filter(([k, v]) => v < passMarksPerSubject);

  let division = 'F';
  let result = 'FAIL';

  if (failingSubjects.length === 0 && percentage >= 33) {
    result = 'PASS';
    if (percentage >= 60) division = 'I';
    else if (percentage >= 45) division = 'II';
    else division = 'III';
  }

  return { totalMarks, percentage, division, result };
}

async function run() {
  const mongoUri = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/app';
  console.log('Connecting to MongoDB:', mongoUri);
  await mongoose.connect(mongoUri);

  const schoolId = 'SCH-DEMO-01';
  const classId = 'CLS-12A';

  // 1. Setup Class 12-A
  let cls = await Class.findOne({ classId });
  if (!cls) {
    cls = new Class({
      classId,
      className: '12',
      section: 'A',
      subject: 'Science & Vocational (XII-A)',
      teacherId: 'teacher1',
      schoolId,
      students: [],
      description: 'Simulated Class XII-A: PCM & PCB with Media & Health Care',
    });
  } else {
    cls.className = '12';
    cls.section = 'A';
    cls.subject = 'Science & Vocational (XII-A)';
    cls.teacherId = 'teacher1';
    cls.schoolId = schoolId;
  }

  // Ensure teacher1 has CLS-12A in classes
  await Teacher.updateOne(
    { teacherId: 'teacher1' },
    { $addToSet: { classes: classId } }
  );

  // 2. Create / Register Simulated Students
  const defaultPasswordHash = await bcrypt.hash('Student@123', 10);
  const studentIds = [];

  for (const item of SIMULATED_STUDENTS) {
    const studentId = `STU-SIM-${item.rollNo}`;
    studentIds.push(studentId);

    await Student.findOneAndUpdate(
      { studentId },
      {
        studentId,
        username: item.rollNo,
        name: item.name,
        stream: item.stream,
        schoolId,
        password: defaultPasswordHash,
        class: '12',
        batch: '2026',
        classes: [classId],
      },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );
  }

  cls.students = studentIds;
  await cls.save();
  console.log(`✓ Enrolled ${studentIds.length} simulated students into ${classId}`);

  // 3. Clear existing old exams for CLS-12A to have a pristine set
  await ExamResult.deleteMany({ classId });
  console.log(`✓ Cleaned previous exams for ${classId}`);

  // 4. Create the 3 Standard Multi-Term Exams matching the Excel structure
  const EXAMS_CONFIG = [
    {
      examId: 'EXAM-2026-12A-JULY',
      examName: 'Class XII-A – Unit Test Result Sheet (July-26)',
      examType: 'unit_test_1',
      month: 'July',
      maxMarksPerSubject: 20,
      totalMaxMarks: 100,
      passMarks: 7,
    },
    {
      examId: 'EXAM-2026-12A-AUG',
      examName: 'Class XII-A – Unit Test Result Sheet (Aug-26)',
      examType: 'unit_test_2',
      month: 'August',
      maxMarksPerSubject: 25,
      totalMaxMarks: 125,
      passMarks: 9,
    },
    {
      examId: 'EXAM-2026-12A-SEPT',
      examName: 'Class XII-A – Quarterly Exam Result Sheet (Sept-26)',
      examType: 'quarterly',
      month: 'September',
      maxMarksPerSubject: 50,
      totalMaxMarks: 250,
      passMarks: 17,
    },
  ];

  for (const ex of EXAMS_CONFIG) {
    const subjects = [
      { key: 'hindi', name: 'Hindi', maxMarks: ex.maxMarksPerSubject, passMarks: ex.passMarks, teacher: 'Mrs. Kiran Sahu' },
      { key: 'vocational', name: 'Media & Ent / Health Care', maxMarks: ex.maxMarksPerSubject, passMarks: ex.passMarks, teacher: 'Mrs. Anamika' },
      { key: 'physics', name: 'Physics', maxMarks: ex.maxMarksPerSubject, passMarks: ex.passMarks, teacher: 'Mrs. Sapana Soni' },
      { key: 'chemistry', name: 'Chemistry', maxMarks: ex.maxMarksPerSubject, passMarks: ex.passMarks, teacher: 'Mrs. Lekha' },
      { key: 'streamSubject', name: 'Maths / Biology', maxMarks: ex.maxMarksPerSubject, passMarks: ex.passMarks, teacher: 'Mrs. Shilpa / Chanchal' },
      { key: 'english', name: 'English', maxMarks: ex.maxMarksPerSubject, passMarks: ex.passMarks, teacher: 'Mrs. Shaily Dwivedi' },
    ];

    const studentScores = SIMULATED_STUDENTS.map((item, idx) => {
      const marks = generateMarks(ex.maxMarksPerSubject, item.targetTier);
      const { totalMarks, percentage, division, result } = calculateScoreMeta(
        marks,
        ex.maxMarksPerSubject,
        ex.totalMaxMarks
      );

      return {
        sNo: idx + 1,
        studentId: `STU-SIM-${item.rollNo}`,
        rollNo: item.rollNo,
        studentName: item.name,
        stream: item.stream,
        vocationalTrade: item.trade,
        marks,
        totalMarks,
        percentage,
        division,
        result,
        remarks: result === 'PASS' ? 'Clear' : 'Reinforcement needed',
      };
    });

    // Subjectwise summary calculation
    const subjectwiseSummary = subjects.map((sub) => {
      const scores = studentScores.map((s) => s.marks[sub.key] || 0);
      const passed = scores.filter((v) => v >= sub.passMarks).length;
      return {
        subject: sub.name,
        enrolled: studentScores.length,
        present: studentScores.length,
        passed,
        passPercentage: Math.round((passed / studentScores.length) * 100),
        failed: studentScores.length - passed,
        subjectTeacher: sub.teacher,
      };
    });

    const passedCount = studentScores.filter((s) => s.result === 'PASS').length;

    await ExamResult.create({
      examId: ex.examId,
      schoolId,
      classId,
      className: '12',
      section: 'A',
      academicYear: '2026',
      examName: ex.examName,
      examType: ex.examType,
      month: ex.month,
      maxMarksPerSubject: ex.maxMarksPerSubject,
      totalMaxMarks: ex.totalMaxMarks,
      passPercentageThreshold: 33,
      subjects,
      studentScores,
      subjectwiseSummary,
      overallSummary: {
        enrolled: studentScores.length,
        present: studentScores.length,
        passed: passedCount,
        passPercentage: Math.round((passedCount / studentScores.length) * 100),
        failed: studentScores.length - passedCount,
      },
      calculationFormula: 'top5_board',
      status: 'published',
      recordedBy: 'teacher1',
    });

    console.log(`✓ Created Exam ${ex.examId}: ${ex.examName} (${studentScores.length} students, ${passedCount} passed)`);
  }

  // 5. Generate daily attendance for these 30 students across school year (106 days)
  console.log('Generating attendance records for simulated cohort...');
  await Attendance.deleteMany({ classId });

  const totalDays = 106;
  const attendanceDocs = [];
  const startDate = new Date('2026-07-01');

  for (let d = 0; d < totalDays; d++) {
    const curDate = new Date(startDate.getTime() + d * 24 * 60 * 60 * 1000);
    // skip Sundays
    if (curDate.getDay() === 0) continue;

    const dateStr = curDate.toISOString().slice(0, 10);

    for (const item of SIMULATED_STUDENTS) {
      const isPresent = (Math.random() * 100) <= item.attRate;
      attendanceDocs.push({
        studentId: `STU-SIM-${item.rollNo}`,
        classId,
        className: '12',
        schoolId,
        teacherId: 'teacher1',
        date: curDate,
        dateString: dateStr,
        status: isPresent ? 'present' : 'absent',
      });
    }
  }

  // Batch insert in chunks of 500
  const CHUNK_SIZE = 500;
  for (let i = 0; i < attendanceDocs.length; i += CHUNK_SIZE) {
    await Attendance.insertMany(attendanceDocs.slice(i, i + CHUNK_SIZE));
  }
  console.log(`✓ Seeded ${attendanceDocs.length} individual attendance records across ${totalDays} days for ${classId}`);

  console.log('\n=============================================================');
  console.log('SIMULATION SEEDING COMPLETED: CLASS 12-A IS READY FOR TESTING');
  console.log('=============================================================');
  process.exit(0);
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
