const mongoose = require('mongoose');
const path = require('path');
const bcrypt = require('bcrypt');
require('dotenv').config({ path: path.join(__dirname, '../.env') });

const School = require('../models/School');
const SchoolAdmin = require('../models/SchoolAdmin');
const Teacher = require('../models/Teacher');
const Student = require('../models/Student');
const Class = require('../models/Class');
const Attendance = require('../models/Attendance');
const Quiz = require('../models/Quiz');
const CounsellingQuestionnaire = require('../models/CounsellingQuestionnaire');
const CounsellingAssessment = require('../models/CounsellingAssessment');
const CounsellingFeedback = require('../models/CounsellingFeedback');

const { getMongoUri } = require('../config/appConfig');
const MONGO_URI = getMongoUri().mongoUri || 'mongodb://127.0.0.1:27017/app';

async function seed() {
  console.log('Connecting to MongoDB at:', MONGO_URI);
  await mongoose.connect(MONGO_URI);
  console.log('Connected to MongoDB successfully.');

  const schoolId = 'SCH-DEMO-01';
  const teacherId = 'teacher1';
  const classId = 'CLS-10A';

  // 1. Ensure School
  let school = await School.findOne({ schoolId });
  if (!school) {
    school = await School.create({
      schoolId,
      schoolName: 'Govt. Model Higher Secondary School, Bhilai',
      location: 'Sector 7, Bhilai, Durg District, Chhattisgarh',
    });
    console.log('Created Demo School:', school.schoolName);
  }

  // 2. Ensure SchoolAdmin
  let admin = await SchoolAdmin.findOne({ username: 'admin' });
  if (!admin) {
    admin = await SchoolAdmin.create({
      username: 'admin',
      name: 'Principal R. K. Sharma',
      schoolId,
      email: 'principal.model@cg.gov.in',
      password: 'password123',
      phone: '9876543210',
    });
    console.log('Created Demo School Admin: admin / password123');
  }

  // 3. Ensure Teacher
  let teacher = await Teacher.findOne({
    $or: [{ teacherId }, { username: 'teacher1' }, { email: 'anita.deshmukh@school.edu.in' }],
  });
  if (!teacher) {
    teacher = new Teacher({
      teacherId,
      username: 'teacher1',
      name: 'Dr. Anita Deshmukh',
      schoolId,
      email: 'anita.deshmukh@school.edu.in',
      password: 'password123',
      phone: '9826012345',
      classes: [classId],
    });
    await teacher.save();
    console.log('Created Demo Teacher: teacher1 (Dr. Anita Deshmukh) / password123');
  } else {
    teacher.teacherId = teacherId;
    teacher.username = 'teacher1';
    teacher.password = 'password123';
    if (!teacher.classes.includes(classId)) {
      teacher.classes.push(classId);
    }
    await teacher.save();
    console.log('Updated Demo Teacher: teacher1 password set to password123');
  }

  // 4. Sample Students List
  const sampleStudents = [
    {
      studentId: 'STU-2026-101',
      name: 'Aarav Verma',
      class: '10',
      batch: '2026',
      schoolId,
      email: 'aarav.v@cgstudents.in',
      phone: '9826100101',
      password: 'password123',
      classes: [classId],
      attendanceTarget: 0.92,
      quizScores: [85, 90, 80],
    },
    {
      studentId: 'STU-2026-102',
      name: 'Priya Patel',
      class: '10',
      batch: '2026',
      schoolId,
      email: 'priya.p@cgstudents.in',
      phone: '9826100102',
      password: 'password123',
      classes: [classId],
      attendanceTarget: 0.95,
      quizScores: [92, 88, 95],
    },
    {
      studentId: 'STU-2026-103',
      name: 'Rajesh Sahu',
      class: '10',
      batch: '2026',
      schoolId,
      email: 'rajesh.s@cgstudents.in',
      phone: '9826100103',
      password: 'password123',
      classes: [classId],
      attendanceTarget: 0.65, // Low attendance flag (<75%)
      quizScores: [65, 70, 68],
    },
    {
      studentId: 'STU-2026-104',
      name: 'Ananya Singh',
      class: '10',
      batch: '2026',
      schoolId,
      email: 'ananya.s@cgstudents.in',
      phone: '9826100104',
      password: 'password123',
      classes: [classId],
      attendanceTarget: 0.88,
      quizScores: [78, 82, 75],
    },
    {
      studentId: 'STU-2026-105',
      name: 'Vikram Dewangan',
      class: '10',
      batch: '2026',
      schoolId,
      email: 'vikram.d@cgstudents.in',
      phone: '9826100105',
      password: 'password123',
      classes: [classId],
      attendanceTarget: 0.96,
      quizScores: [95, 94, 98],
    },
    {
      studentId: 'STU-2026-106',
      name: 'Sunita Markam',
      class: '10',
      batch: '2026',
      schoolId,
      email: 'sunita.m@cgstudents.in',
      phone: '9826100106',
      password: 'password123',
      classes: [classId],
      attendanceTarget: 0.88,
      quizScores: [30, 32, 28], // Academic support flag (<40%)
    },
  ];

  const studentIds = sampleStudents.map((s) => s.studentId);

  // 5. Ensure Class
  let cls = await Class.findOne({ classId });
  if (!cls) {
    cls = await Class.create({
      classId,
      className: '10',
      subject: 'Science & Mathematics',
      teacherId,
      schoolId,
      students: studentIds,
      description: 'Class 10 Section A - Academic Year 2026-27',
    });
    console.log('Created Demo Class: Class 10 (Science & Mathematics) with 6 students.');
  } else {
    cls.students = studentIds;
    await cls.save();
  }

  // 6. Insert or Update Students
  for (const s of sampleStudents) {
    let student = await Student.findOne({ studentId: s.studentId });
    if (!student) {
      student = new Student({
        studentId: s.studentId,
        username: s.studentId,
        name: s.name,
        class: s.class,
        batch: s.batch,
        schoolId: s.schoolId,
        email: s.email,
        phone: s.phone,
        password: s.password,
        classes: s.classes,
        quizAttempted: s.quizScores.map((score, idx) => ({
          quizId: `QUIZ-OCT-2026-0${idx + 1}`,
          attemptMode: 'quiz',
          score: {
            correct: Math.round(score / 10),
            incorrect: 10 - Math.round(score / 10),
            unattempted: 0,
          },
          attemptedAt: new Date(2026, 9, 5 + idx * 7),
        })),
      });
      await student.save();
      console.log(`Created student: ${s.name} (${s.studentId})`);
    } else {
      if (!student.classes.includes(classId)) {
        student.classes.push(classId);
      }
      student.quizAttempted = s.quizScores.map((score, idx) => ({
        quizId: `QUIZ-OCT-2026-0${idx + 1}`,
        attemptMode: 'quiz',
        score: {
          correct: Math.round(score / 10),
          incorrect: 10 - Math.round(score / 10),
          unattempted: 0,
        },
        attemptedAt: new Date(2026, 9, 5 + idx * 7),
      }));
      await student.save();
    }
  }

  // 7. Seed October 2026 Daily Attendance (Oct 1 to Oct 24)
  console.log('Seeding October 2026 Attendance Records for Class 10A...');
  const octoberDays = 24;
  let attendanceCount = 0;

  for (let day = 1; day <= octoberDays; day++) {
    const dateObj = new Date(2026, 9, day);
    const dayOfWeek = dateObj.getDay();
    if (dayOfWeek === 0) continue; // Skip Sundays

    const dayStr = day < 10 ? `0${day}` : `${day}`;
    const dateString = `2026-10-${dayStr}`;

    for (const s of sampleStudents) {
      const randSeed = ((s.studentId.charCodeAt(11) || 1) * day * 17) % 100;
      let status = 'present';
      if (randSeed > s.attendanceTarget * 100) {
        status = randSeed > 92 ? 'late' : 'absent';
      }

      await Attendance.findOneAndUpdate(
        { studentId: s.studentId, classId, dateString },
        {
          studentId: s.studentId,
          classId,
          schoolId,
          date: dateObj,
          dateString,
          status,
          recordedBy: teacherId,
          remarks: status === 'absent' ? 'Family function / illness' : '',
        },
        { upsert: true, new: true }
      );
      attendanceCount++;
    }
  }
  console.log(`Successfully seeded ${attendanceCount} daily attendance records for October 2026.`);

  // 8. Seed Counselling Data
  console.log('Seeding Career Discovery & Counselling Records...');

  // Student 101: Aarav Verma (Complete: Questionnaire, Assessment, Feedback)
  await CounsellingQuestionnaire.findOneAndUpdate(
    { studentId: 'STU-2026-101' },
    {
      studentId: 'STU-2026-101',
      schoolId,
      responses: [
        {
          questionId: 'q1_interest',
          answer: 'Building circuits, solving algebra puzzles, and computer programming.',
          proof: 'Built an automated Arduino water-level indicator for our school overhead tank.'
        },
        {
          questionId: 'q2_joy',
          answer: 'Hands-on robotics prototyping and mathematical problem solving.'
        },
        {
          questionId: 'q3_superpower',
          answer: 'Analytical precision, persistent logic, fast debugging.'
        },
        {
          questionId: 'q4_environment',
          answer: 'High-tech engineering laboratory or computing research centre.'
        },
        {
          questionId: 'q6_career',
          answer: 'Aerospace & Robotics Engineering at ISRO / IIT.'
        },
        {
          questionId: 'q10_growth',
          answer: 'Competitive Exam Mentorship and Advanced Physics Olympiad training.'
        }
      ],
      status: 'completed',
      completedAt: new Date(2026, 9, 12),
    },
    { upsert: true, new: true }
  );

  await CounsellingAssessment.findOneAndUpdate(
    { studentId: 'STU-2026-101' },
    {
      studentId: 'STU-2026-101',
      schoolId,
      score: 13,
      totalQuestions: 15,
      responses: [
        { questionId: 'mcq_1', selectedOption: 'A', isCorrect: true },
        { questionId: 'mcq_2', selectedOption: 'B', isCorrect: true },
        { questionId: 'mcq_3', selectedOption: 'C', isCorrect: true },
        { questionId: 'mcq_4', selectedOption: 'D', isCorrect: false },
        { questionId: 'mcq_5', selectedOption: 'A', isCorrect: true },
      ],
      status: 'completed',
      completedAt: new Date(2026, 9, 14),
    },
    { upsert: true, new: true }
  );

  await CounsellingFeedback.findOneAndUpdate(
    { studentId: 'STU-2026-101' },
    {
      studentId: 'STU-2026-101',
      teacherId,
      schoolId,
      ratings: [
        { questionId: 'comp_logical_reasoning', rating: 5 },
        { questionId: 'comp_scientific_curiosity', rating: 5 },
        { questionId: 'comp_focus_diligence', rating: 4 },
        { questionId: 'comp_teamwork', rating: 4 },
      ],
      strongestAreas: ['Logical Reasoning', 'Mathematics', 'Scientific Inquiry'],
      interestedAreas: ['Science (PCM)', 'Computer Science & AI', 'Robotics Engineering'],
      workingStyle: 'Methodical, deeply focused, and persistent with difficult challenges.',
      comment: 'Aarav exhibits exceptional mathematical intuition and analytical maturity. Recommended strongly for IIT-JEE/State Engineering stream.',
      status: 'completed',
      completedAt: new Date(2026, 9, 18),
    },
    { upsert: true, new: true }
  );

  // Student 102: Priya Patel (Complete: Questionnaire, Assessment, Feedback)
  await CounsellingQuestionnaire.findOneAndUpdate(
    { studentId: 'STU-2026-102' },
    {
      studentId: 'STU-2026-102',
      schoolId,
      responses: [
        {
          questionId: 'q1_interest',
          answer: 'Plant biology, human anatomy, healthcare, and helping patients.',
          proof: 'Maintained the school medicinal herb garden and organized the first-aid kit.'
        },
        {
          questionId: 'q2_joy',
          answer: 'Microscopic biological study and volunteering at local health camps.'
        },
        {
          questionId: 'q3_superpower',
          answer: 'Empathetic listening, careful observation, anatomical recall.'
        },
        {
          questionId: 'q4_environment',
          answer: 'Modern hospital, clinical research lab, or botanical center.'
        },
        {
          questionId: 'q6_career',
          answer: 'Medical Doctor (MBBS) / Clinical Biotechnologist.'
        },
        {
          questionId: 'q10_growth',
          answer: 'NEET Medical Exam Coaching and practical hospital exposure.'
        }
      ],
      status: 'completed',
      completedAt: new Date(2026, 9, 10),
    },
    { upsert: true, new: true }
  );

  await CounsellingAssessment.findOneAndUpdate(
    { studentId: 'STU-2026-102' },
    {
      studentId: 'STU-2026-102',
      schoolId,
      score: 14,
      totalQuestions: 15,
      responses: [
        { questionId: 'mcq_1', selectedOption: 'A', isCorrect: true },
        { questionId: 'mcq_2', selectedOption: 'B', isCorrect: true },
      ],
      status: 'completed',
      completedAt: new Date(2026, 9, 12),
    },
    { upsert: true, new: true }
  );

  await CounsellingFeedback.findOneAndUpdate(
    { studentId: 'STU-2026-102' },
    {
      studentId: 'STU-2026-102',
      teacherId,
      schoolId,
      ratings: [
        { questionId: 'comp_bio_curiosity', rating: 5 },
        { questionId: 'comp_empathy', rating: 5 },
        { questionId: 'comp_consistency', rating: 5 },
      ],
      strongestAreas: ['Biology & Life Sciences', 'Empathy & Patient Care', 'Observation'],
      interestedAreas: ['Science (PCB)', 'Medicine (MBBS/BAMS)', 'Biotechnology'],
      workingStyle: 'Patient, attentive listener, thorough documentation.',
      comment: 'Priya possesses outstanding observational abilities and genuine empathy for patient welfare. Strongly recommended for Medical/NEET preparation.',
      status: 'completed',
      completedAt: new Date(2026, 9, 19),
    },
    { upsert: true, new: true }
  );

  // Student 105: Vikram Dewangan (Complete: Questionnaire & Assessment)
  await CounsellingQuestionnaire.findOneAndUpdate(
    { studentId: 'STU-2026-105' },
    {
      studentId: 'STU-2026-105',
      schoolId,
      responses: [
        {
          questionId: 'q1_interest',
          answer: 'Web technology, software tools, and digital system automation.',
          proof: 'Assisted computer lab teacher in local LAN server network config.'
        }
      ],
      status: 'completed',
      completedAt: new Date(2026, 9, 8),
    },
    { upsert: true, new: true }
  );

  await CounsellingAssessment.findOneAndUpdate(
    { studentId: 'STU-2026-105' },
    {
      studentId: 'STU-2026-105',
      schoolId,
      score: 15,
      totalQuestions: 15,
      responses: [],
      status: 'completed',
      completedAt: new Date(2026, 9, 9),
    },
    { upsert: true, new: true }
  );

  console.log('----------------------------------------------------');
  console.log('Demo Data Seeding Complete!');
  console.log('School:   Govt. Model Higher Secondary School, Bhilai (SCH-DEMO-01)');
  console.log('Admin:    admin / password123');
  console.log('Teacher:  teacher1 / password123 (Class 10A)');
  console.log('Students: STU-2026-101 to 106 / password123');
  console.log('Attendance: October 2026 daily logs complete with low attendance flags for STU-2026-103 & 106.');
  console.log('Counselling: Multi-stage evaluations seeded for Aarav, Priya, Vikram.');
  console.log('----------------------------------------------------');

  await mongoose.disconnect();
}

seed().catch((err) => {
  console.error('Seed Error:', err);
  process.exit(1);
});
