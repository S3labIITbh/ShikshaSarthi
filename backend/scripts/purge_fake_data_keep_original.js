// Safety guard: this script PERMANENTLY DELETES students, classes, exams and attendance not on its keep-list.
// It must never run against a real school database by accident.
if (!process.argv.includes("--confirm-delete")) {
  console.error("Refusing to run: this script PERMANENTLY DELETES students, classes, exams and attendance not on its keep-list.\n" +
    "Only use it on a test/demo database, then re-run with --confirm-delete");
  process.exit(1);
}

const path = require('path');
const mongoose = require('mongoose');
require('dotenv').config({ path: path.join(__dirname, '../.env') });

const { getMongoUri } = require('../config/appConfig');
const MONGO_URI = getMongoUri().mongoUri || 'mongodb://127.0.0.1:27017/app';

const Student = require('../models/Student');
const Class = require('../models/Class');
const Teacher = require('../models/Teacher');
const ExamResult = require('../models/ExamResult');
const Attendance = require('../models/Attendance');
const School = require('../models/School');

async function purgeFakeData() {
  console.log('Connecting to MongoDB:', MONGO_URI);
  await mongoose.connect(MONGO_URI);
  console.log('Connected to MongoDB.');

  // 1. Identify real student IDs
  // Real Class XII-B students (28 from official Excel sheet)
  const real12BStudentIds = [];
  for (let r = 12201; r <= 12210; r++) real12BStudentIds.push(`STU-XII-${r}`);
  for (let r = 12301; r <= 12318; r++) real12BStudentIds.push(`STU-XII-${r}`);

  // Real Class 10-A students (6 from Career Counselling Module)
  const real10AStudentIds = [
    'STU-2026-101',
    'STU-2026-102',
    'STU-2026-103',
    'STU-2026-104',
    'STU-2026-105',
    'STU-2026-106'
  ];

  const allRealStudentIds = [...real12BStudentIds, ...real10AStudentIds];
  console.log(`Preserving ${allRealStudentIds.length} authentic students (${real12BStudentIds.length} Class XII-B, ${real10AStudentIds.length} Class 10-A)`);

  // 2. Delete all fake students
  const studentDeleteResult = await Student.deleteMany({
    studentId: { $nin: allRealStudentIds }
  });
  console.log(`Deleted ${studentDeleteResult.deletedCount} fake/simulated students.`);

  // 3. Keep ONLY real exams from the Excel sheet:
  const realExamIds = [
    'EXAM-2026-12B-JULY',
    'EXAM-2026-12B-AUG',
    'EXAM-2026-12B-QUARTERLY'
  ];
  const examDeleteResult = await ExamResult.deleteMany({
    examId: { $nin: realExamIds }
  });
  console.log(`Deleted ${examDeleteResult.deletedCount} fake/synthetic exams. Kept official exams: ${realExamIds.join(', ')}`);

  // 4. Clean up Classes: keep ONLY CLS-12B and CLS-10A
  const realClassIds = ['CLS-12B', 'CLS-10A'];
  const classDeleteResult = await Class.deleteMany({
    classId: { $nin: realClassIds }
  });
  console.log(`Deleted ${classDeleteResult.deletedCount} fake/dummy classes.`);

  // Ensure CLS-12B has only the 28 real students
  await Class.findOneAndUpdate(
    { classId: 'CLS-12B' },
    {
      $set: {
        className: '12',
        section: 'B',
        subject: 'Science & Vocational (XII-B)',
        teacherId: 'teacher1',
        schoolId: 'SCH-DEMO-01',
        students: real12BStudentIds,
        description: 'Class XII Section B (Science: PCM / PCB with Media & Ent / Health Care)'
      }
    },
    { upsert: true }
  );

  // Ensure CLS-10A has only the 6 real students
  await Class.findOneAndUpdate(
    { classId: 'CLS-10A' },
    {
      $set: {
        className: '10',
        section: 'A',
        subject: 'Science & Mathematics',
        teacherId: 'teacher1',
        schoolId: 'SCH-DEMO-01',
        students: real10AStudentIds,
        description: 'Class 10 Section A - Academic Year 2026-27'
      }
    },
    { upsert: true }
  );

  // 5. Update Teacher1 classes
  await Teacher.findOneAndUpdate(
    { teacherId: 'teacher1' },
    {
      $set: {
        classes: ['CLS-12B', 'CLS-10A']
      }
    }
  );
  console.log('Updated Teacher teacher1 classes: CLS-12B, CLS-10A');

  // 6. Delete all attendance records for fake students or fake classes
  const attendanceDeleteResult = await Attendance.deleteMany({
    $or: [
      { classId: { $nin: realClassIds } },
      { studentId: { $nin: allRealStudentIds } }
    ]
  });
  console.log(`Deleted ${attendanceDeleteResult.deletedCount} fake attendance records.`);

  console.log('\n--- Purge complete. Re-syncing authentic Excel marks & attendance ---');
  await mongoose.disconnect();
}

purgeFakeData().catch(err => {
  console.error('Purge error:', err);
  process.exit(1);
});

