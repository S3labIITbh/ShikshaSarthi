// Safety guard: this script creates demo quizzes and reports.
// It must never run against a real school database by accident.
if (!process.argv.includes("--demo-data")) {
  console.error("Refusing to run: this script creates demo quizzes and reports.\n" +
    "Only use it on a test/demo database, then re-run with --demo-data");
  process.exit(1);
}

const mongoose = require('mongoose');
const Quiz = require('../models/Quiz');
const QuizReport = require('../models/QuizReport');
const StudentReport = require('../models/StudentReport');
const Teacher = require('../models/Teacher');
const Student = require('../models/Student');
const Question = require('../models/Question');

async function seedDemoQuizzes() {
  const mongoUri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/app';
  await mongoose.connect(mongoUri);
  console.log('Connected to MongoDB for quiz seeding...');

  // Find teacher1 (Dr. Anita Deshmukh)
  const teacher = await Teacher.findOne({ teacherId: 'teacher1' });
  if (!teacher) {
    console.error('Teacher teacher1 not found');
    await mongoose.disconnect();
    return;
  }

  // Get sample questions
  const sampleQuestions = await Question.find({}).limit(50).lean();
  const qIds = sampleQuestions.map(q => q._id.toString());

  // Get students
  const students12B = await Student.find({ classes: 'CLS-12B' }).limit(35).lean();
  const students11A = await Student.find({ classes: 'CLS-11A' }).limit(25).lean();
  const students09A = await Student.find({ classes: 'CLS-09A' }).limit(20).lean();

  const quizConfigs = [
    {
      quizId: 'QUIZ-PHY-12B-01',
      title: 'Physics: Ray Optics & Electric Charges Diagnostic',
      classId: 'CLS-12B',
      students: students12B.slice(0, 28),
      timeLimit: 25,
      questions: qIds.slice(0, 10),
    },
    {
      quizId: 'QUIZ-CHEM-12B-01',
      title: 'Chemistry: Electrochemistry & Solutions Quick Quiz',
      classId: 'CLS-12B',
      students: students12B.slice(5, 30),
      timeLimit: 20,
      questions: qIds.slice(10, 20),
    },
    {
      quizId: 'QUIZ-MATH-11A-01',
      title: 'Mathematics: Sets, Relations & Quadratic Equations',
      classId: 'CLS-11A',
      students: students11A.slice(0, 22),
      timeLimit: 30,
      questions: qIds.slice(20, 30),
    },
    {
      quizId: 'QUIZ-SCI-09A-01',
      title: 'Science: Matter & Fundamental Unit of Life',
      classId: 'CLS-09A',
      students: students09A.slice(0, 18),
      timeLimit: 15,
      questions: qIds.slice(30, 40),
    },
  ];

  const createdQuizObjectIds = [];

  for (const cfg of quizConfigs) {
    const studentIds = cfg.students.map(s => s.studentId || s._id.toString());

    // 1. Create/Update StudentReports first
    for (let i = 0; i < cfg.students.length; i++) {
      const st = cfg.students[i];
      const stId = st.studentId || st._id.toString();
      // Score between 7 and 10 out of 10
      const correct = 7 + (i % 4 > 2 ? 0 : i % 3);
      const incorrect = 10 - correct;
      const unattempted = 0;
      const timeTaken = 450 + (i * 18) % 500;

      await StudentReport.findOneAndUpdate(
        { quizId: cfg.quizId, studentId: stId },
        {
          $set: {
            quizId: cfg.quizId,
            studentId: stId,
            attemptMode: 'quiz',
            submissionStatus: 'submitted',
            correct,
            incorrect,
            unattempted,
            timeTaken,
            answers: cfg.questions.map((qid, qIdx) => ({
              questionId: qid,
              questionType: 'mcq',
              isCorrect: qIdx < correct,
              timeSpent: Math.floor(timeTaken / 10),
            })),
            createdAt: new Date('2026-09-16T14:30:00.000Z'),
            updatedAt: new Date('2026-09-16T14:30:00.000Z'),
          },
        },
        { upsert: true }
      );
    }

    // 2. Create/Update Quiz
    const quizDoc = {
      quizId: cfg.quizId,
      teacherId: 'teacher1',
      title: cfg.title,
      mode: 'quiz',
      questions: cfg.questions,
      attemptedBy: studentIds,
      timeLimit: cfg.timeLimit,
      totalQuestions: cfg.questions.length,
      questionTypes: {
        mcq: cfg.questions.length,
        custom: 0,
        audio: 0,
        video: 0,
        puzzle: 0,
      },
      audience: {
        type: 'classes',
        classIds: [cfg.classId],
      },
      createdAt: new Date('2026-09-15T10:00:00.000Z'),
      updatedAt: new Date('2026-09-15T10:00:00.000Z'),
    };

    const updatedQuiz = await Quiz.findOneAndUpdate(
      { quizId: cfg.quizId },
      { $set: quizDoc },
      { upsert: true, new: true }
    );
    if (updatedQuiz) createdQuizObjectIds.push(updatedQuiz._id);

    // 3. Create/Update QuizReport
    const questionStats = cfg.questions.map(qid => ({
      questionId: new mongoose.Types.ObjectId(qid),
      correctCount: Math.floor(cfg.students.length * 0.78),
      incorrectCount: Math.floor(cfg.students.length * 0.18),
      unattemptedCount: Math.floor(cfg.students.length * 0.04),
    }));

    await QuizReport.findOneAndUpdate(
      { quizId: cfg.quizId },
      { $set: { quizId: cfg.quizId, questionStats } },
      { upsert: true }
    );
  }

  // 4. Update teacher1's quizzesCreated
  await Teacher.updateOne(
    { teacherId: 'teacher1' },
    { $addToSet: { quizzesCreated: { $each: createdQuizObjectIds } } }
  );

  console.log(`Successfully seeded ${quizConfigs.length} quizzes and ${studentReportsCount()} student submissions for Dr. Anita Deshmukh!`);

  async function studentReportsCount() {
    return await StudentReport.countDocuments({ quizId: { $in: quizConfigs.map(c => c.quizId) } });
  }

  const count = await studentReportsCount();
  console.log(`Total Student Reports now: ${count}`);

  await mongoose.disconnect();
}

seedDemoQuizzes().catch(err => {
  console.error('Error seeding quizzes:', err);
  process.exit(1);
});
