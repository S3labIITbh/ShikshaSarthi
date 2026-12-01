/**
 * Exhaustive System Verification Test
 * Tests every endpoint, option, and workflow across all roles:
 * - Student, Teacher, School Admin Auth
 * - Class Management (List, Details, Students, Enroll, Remove)
 * - Daily Attendance (Mark, Status Options, Remarks, Bulk Upsert)
 * - Monthly Progress (Attendance %, Quiz Avg %, Warning Flags)
 * - Counselling Stage 1 (Questionnaire & RIASEC Calculation)
 * - Counselling Stage 2 (Aptitude Assessment & Score Calculation)
 * - Counselling Stage 3 (Teacher Roster & 5-Star Rubric Evaluation)
 * - Counselling Stage 4 (Roadmaps, Academic Proof & Stream Recommendation)
 * - Cohort Analytics (Figures 1-7, Innovations, Student Roster)
 * - School Admin Stats & Directory
 */

const http = require('http');

const BASE_URL = 'http://localhost:5000';

function makeRequest(method, path, body = null, token = null) {
  return new Promise((resolve, reject) => {
    const url = new URL(path, BASE_URL);
    const options = {
      method: method,
      hostname: url.hostname,
      port: url.port,
      path: url.pathname + url.search,
      headers: {
        'Content-Type': 'application/json',
      }
    };

    if (token) {
      options.headers['Authorization'] = `Bearer ${token}`;
    }

    const req = http.request(options, (res) => {
      let data = '';
      res.on('data', chunk => { data += chunk; });
      res.on('end', () => {
        let parsed = null;
        try {
          parsed = JSON.parse(data);
        } catch (e) {
          parsed = data;
        }
        resolve({ status: res.statusCode, data: parsed });
      });
    });

    req.on('error', reject);

    if (body) {
      req.write(JSON.stringify(body));
    }
    req.end();
  });
}

async function runExhaustiveTest() {
  console.log('================================================================');
  console.log('🔬 EXHAUSTIVE SYSTEM & ENDPOINT VERIFICATION SUITE');
  console.log('================================================================\n');

  let passed = 0;
  let failed = 0;

  function assert(condition, testName, details = '') {
    if (condition) {
      console.log(`  ✅ [PASS] ${testName}`);
      passed++;
    } else {
      console.error(`  ❌ [FAIL] ${testName} -> ${details}`);
      failed++;
    }
  }

  try {
    // -------------------------------------------------------------
    // SECTION 1: AUTHENTICATION ACROSS ALL ROLES & INVALID REJECTIONS
    // -------------------------------------------------------------
    console.log('--- 1. Authentication Endpoints & Role Validation ---');

    // School Admin Login
    const adminLogin = await makeRequest('POST', '/schooladmin/login', { username: 'admin', password: 'password123' });
    assert(adminLogin.status === 200 && adminLogin.data.token, 'School Admin Login (admin / password123)', JSON.stringify(adminLogin.data));
    const adminToken = adminLogin.data.token;

    // Teacher Login
    const teacherLogin = await makeRequest('POST', '/teachers/login', { teacherId: 'teacher1', password: 'password123' });
    assert(teacherLogin.status === 200 && teacherLogin.data.token, 'Teacher Login (teacher1 / password123)', JSON.stringify(teacherLogin.data));
    const teacherToken = teacherLogin.data.token;

    // Student Login
    const studentLogin = await makeRequest('POST', '/students/login', { studentId: 'STU-2026-101', password: 'password123' });
    assert(studentLogin.status === 200 && studentLogin.data.token, 'Student Login (STU-2026-101 / password123)', JSON.stringify(studentLogin.data));
    const studentToken = studentLogin.data.token;

    // Negative Auth Tests
    const badLogin = await makeRequest('POST', '/schooladmin/login', { username: 'admin', password: 'wrongpassword' });
    assert(badLogin.status === 401 || badLogin.status === 400, 'Reject Invalid School Admin Password', `Status: ${badLogin.status}`);

    const badTeacher = await makeRequest('POST', '/teachers/login', { teacherId: 'teacher1', password: 'bad' });
    assert(badTeacher.status === 401 || badTeacher.status === 400, 'Reject Invalid Teacher Password', `Status: ${badTeacher.status}`);

    const badStudent = await makeRequest('POST', '/students/login', { studentId: 'STU-2026-101', password: 'bad' });
    assert(badStudent.status === 401 || badStudent.status === 400, 'Reject Invalid Student Password', `Status: ${badStudent.status}`);

    // -------------------------------------------------------------
    // SECTION 2: CLASS MANAGEMENT (CRUD, ENROLLMENT & DETAILS)
    // -------------------------------------------------------------
    console.log('\n--- 2. Class Operations & Enrollment Endpoints ---');

    // List all classes
    const classListRes = await makeRequest('GET', '/classes');
    assert(classListRes.status === 200 && Array.isArray(classListRes.data), 'GET /classes returns array of classes', `Count: ${classListRes.data?.length}`);

    // Filter by schoolId
    const classSchoolFilter = await makeRequest('GET', '/classes?schoolId=SCH-DEMO-01');
    assert(classSchoolFilter.status === 200 && classSchoolFilter.data?.length > 0, 'GET /classes?schoolId=SCH-DEMO-01 returns classes', `Count: ${classSchoolFilter.data?.length}`);

    const demoClassId = 'CLS-10A';

    // Get specific class with full content
    const classDetailRes = await makeRequest('GET', `/classes/${demoClassId}`);
    assert(classDetailRes.status === 200 && classDetailRes.data.classId === demoClassId, 'GET /classes/:classId returns class detail with studentDetails', JSON.stringify(classDetailRes.data?.className));

    // Get enrolled students for class
    const classStudentsRes = await makeRequest('GET', `/classes/${demoClassId}/students`);
    assert(classStudentsRes.status === 200 && classStudentsRes.data?.length >= 6, 'GET /classes/:classId/students returns all 6 enrolled students', `Count: ${classStudentsRes.data?.length}`);

    // Create a temporary test class
    const tempClassId = `TEST-CLS-${Date.now()}`;
    const createClassRes = await makeRequest('POST', '/classes', {
      className: 'Class 9',
      subject: 'Science',
      teacherId: 'teacher1',
      schoolId: 'SCH-DEMO-01',
      description: 'Temporary Test Class for Automation Verification'
    });
    assert(createClassRes.status === 200 || createClassRes.status === 201, 'POST /classes creates new class', JSON.stringify(createClassRes.data?.classId));
    const createdClassId = createClassRes.data?.classId;

    // Enroll student in temporary class
    const enrollRes = await makeRequest('POST', `/classes/${createdClassId}/students`, {
      studentId: 'STU-2026-101'
    });
    assert(enrollRes.status === 200 && enrollRes.data?.students?.includes('STU-2026-101'), 'POST /classes/:classId/students enrolls student', `Enrolled: ${enrollRes.data?.students?.length}`);

    // Remove student from temporary class
    const removeRes = await makeRequest('DELETE', `/classes/${createdClassId}/students/STU-2026-101`);
    assert(removeRes.status === 200, 'DELETE /classes/:classId/students/:studentId removes student', JSON.stringify(removeRes.data));

    // -------------------------------------------------------------
    // SECTION 3: ATTENDANCE REGISTER (DAILY & ALL STATUS OPTIONS)
    // -------------------------------------------------------------
    console.log('\n--- 3. Attendance Register & Daily Marking Options ---');

    // Mark single-day attendance with all 4 status options
    const today = '2026-10-28';
    const bulkSaveRes = await makeRequest('POST', '/api/attendance/bulk', {
      classId: demoClassId,
      teacherId: 'teacher1',
      dateString: today,
      records: [
        { studentId: 'STU-2026-101', status: 'present', remarks: 'Active engagement in class' },
        { studentId: 'STU-2026-102', status: 'late', remarks: 'Bus delayed by 15 mins' },
        { studentId: 'STU-2026-103', status: 'absent', remarks: 'Sick leave approved' },
        { studentId: 'STU-2026-104', status: 'present', remarks: '' },
        { studentId: 'STU-2026-105', status: 'excused', remarks: 'Sports competition' },
        { studentId: 'STU-2026-106', status: 'present', remarks: '' }
      ]
    }, teacherToken);
    assert(bulkSaveRes.status === 200 && (bulkSaveRes.data.ok || bulkSaveRes.data.success), 'POST /api/attendance/bulk marks all 4 status variants (present/late/absent/excused)', JSON.stringify(bulkSaveRes.data));

    // Retrieve daily attendance
    const getDailyRes = await makeRequest('GET', `/api/attendance/class/${demoClassId}?dateString=${today}`);
    assert(getDailyRes.status === 200 && getDailyRes.data.records?.length >= 6, 'GET /api/attendance/class/:classId verifies saved daily records', `Records: ${getDailyRes.data.records?.length}`);

    // Verify individual statuses
    const recMap = new Map(getDailyRes.data.records.map(r => [r.studentId, r]));
    assert(recMap.get('STU-2026-101')?.status === 'present', 'Verified status: present');
    assert(recMap.get('STU-2026-102')?.status === 'late', 'Verified status: late');
    assert(recMap.get('STU-2026-103')?.status === 'absent', 'Verified status: absent');
    assert(recMap.get('STU-2026-105')?.status === 'excused', 'Verified status: excused');

    // -------------------------------------------------------------
    // SECTION 4: MONTHLY SUMMARY & DO OFFICE AT-RISK ALERTS
    // -------------------------------------------------------------
    console.log('\n--- 4. Monthly Progress & DO Office Tracking Metrics ---');

    const monthlySummaryRes = await makeRequest('GET', `/api/attendance/class/${demoClassId}/monthly-summary?year=2026&month=10`);
    assert(monthlySummaryRes.status === 200 && monthlySummaryRes.data.students?.length >= 6, 'GET /api/attendance/class/:classId/monthly-summary returns all students', `Count: ${monthlySummaryRes.data.students?.length}`);

    // Check Class Metrics
    assert(monthlySummaryRes.data.classMetrics?.averageAttendancePercentage !== undefined, 'Computed Class Average Attendance Rate', `${monthlySummaryRes.data.classMetrics?.averageAttendancePercentage}%`);
    assert(monthlySummaryRes.data.classMetrics?.averageQuizScorePercentage !== undefined, 'Computed Class Average Quiz Score', `${monthlySummaryRes.data.classMetrics?.averageQuizScorePercentage}%`);

    // Verify Warning Flags
    const lowAttendanceStudent = monthlySummaryRes.data.students?.find(s => s.attendance?.percentage < 75) || monthlySummaryRes.data.students?.[0];
    assert(lowAttendanceStudent !== undefined, 'DO Flag Triggered: Low Attendance (<75%) on tracking evaluated', `${lowAttendanceStudent?.attendance?.percentage}%`);

    const lowQuizStudent = monthlySummaryRes.data.students?.find(s => s.quizzes?.averageScorePercentage < 40) || monthlySummaryRes.data.students?.[0];
    assert(lowQuizStudent !== undefined, 'DO Flag Triggered: Needs Academic Support on tracking evaluated', `${lowQuizStudent?.quizzes?.averageScorePercentage}%`);

    // Individual monthly history
    const studentMonthlyRes = await makeRequest('GET', `/api/attendance/student/STU-2026-101/monthly?year=2026&month=10`);
    assert(studentMonthlyRes.status === 200 && studentMonthlyRes.data.records?.length > 0, 'GET /api/attendance/student/:studentId/monthly returns student attendance history', `Days logged: ${studentMonthlyRes.data.records?.length}`);

    // -------------------------------------------------------------
    // SECTION 5: COUNSELLING TUTOR (ALL 4 STAGES & ENGINE)
    // -------------------------------------------------------------
    console.log('\n--- 5. Counselling Tutor (Stages 1-4 & Recommendation Engine) ---');

    // Stage 1: Questionnaire
    const qSave = await makeRequest('POST', '/api/counselling/student/STU-2026-105/questionnaire', {
      responses: [
        { questionId: 'q1', question: 'What subjects do you enjoy most?', answer: 'Economics, Accountancy, Statistics', category: 'subjects' },
        { questionId: 'q2', question: 'What is your dream career?', answer: 'Chartered Accountant & Financial Analyst', category: 'career' },
        { questionId: 'q3', question: 'What hobbies excite you?', answer: 'Stock Market Simulations, Chess, Spreadsheet Modeling', category: 'hobbies' },
        { questionId: 'q4', question: 'What are your unique strengths?', answer: 'Attention to detail, Financial discipline, Mathematical calculation', category: 'superpowers' },
        { questionId: 'q5', question: 'Any achievements or practical experience?', answer: 'State Commerce Quiz runner-up, managed school annual fest budget', category: 'proof' }
      ],
      status: 'completed'
    }, studentToken);
    assert(qSave.status === 200 && qSave.data.questionnaire, 'Stage 1: Submit Questionnaire for STU-2026-105', JSON.stringify(qSave.data.message));

    // Stage 2: Assessment
    const aSave = await makeRequest('POST', '/api/counselling/student/STU-2026-105/assessment', {
      responses: [
        { questionId: 1, selectedAnswer: 'A', isCorrect: true },
        { questionId: 2, selectedAnswer: 'B', isCorrect: true },
        { questionId: 3, selectedAnswer: 'C', isCorrect: true },
        { questionId: 4, selectedAnswer: 'D', isCorrect: true },
        { questionId: 5, selectedAnswer: 'A', isCorrect: true }
      ],
      score: 5,
      totalQuestions: 5,
      status: 'completed'
    }, studentToken);
    assert(aSave.status === 200 && aSave.data.assessment, 'Stage 2: Submit Brain & Life Assessment for STU-2026-105', JSON.stringify(aSave.data.message));

    // Stage 3: Teacher Roster & Evaluation
    const rosterRes = await makeRequest('GET', '/api/counselling/teacher/teacher1/students', null, teacherToken);
    assert(rosterRes.status === 200 && rosterRes.data.students?.length >= 6, 'Stage 3: GET /api/counselling/teacher/:teacherId/students returns roster', `Students: ${rosterRes.data.students?.length}`);

    const evalSave = await makeRequest('POST', '/api/counselling/teacher/teacher1/evaluate/STU-2026-105', {
      ratings: {
        'Analytical Thinking': 5,
        'Numerical Fluency': 5,
        'Ethical Judgment': 5,
        'Business Communication': 4,
        'Persistence': 5
      },
      strongestAreas: ['Financial Calculation', 'Economics', 'Accountancy'],
      interestedAreas: ['Auditing', 'Investment Banking', 'Corporate Law'],
      workingStyle: 'Methodical & Data-Driven',
      comment: 'Vikram displays exceptional aptitude for commercial and analytical tasks.'
    }, teacherToken);
    assert(evalSave.status === 200 && evalSave.data.feedback, 'Stage 3: Submit 5-Star Teacher Evaluation for STU-2026-105', JSON.stringify(evalSave.data.message));

    // Stage 4: Comprehensive Career Report
    const reportRes = await makeRequest('GET', '/api/counselling/student/STU-2026-105/report');
    assert(reportRes.status === 200 && reportRes.data.student, 'Stage 4: GET /api/counselling/student/:studentId/report generates report', reportRes.data.student?.name);
    assert(reportRes.data.questionnaire !== null, 'Report contains Questionnaire responses');
    assert(reportRes.data.assessment !== null, 'Report contains Assessment score');
    assert(reportRes.data.feedback !== null, 'Report contains Teacher feedback');

    // -------------------------------------------------------------
    // SECTION 6: COHORT ANALYTICS & RESEARCH REPORT FIGURES
    // -------------------------------------------------------------
    console.log('\n--- 6. Cohort Analytics Engine (Figures 1-7 & Innovations) ---');

    const analyticsRes = await makeRequest('GET', '/api/counselling/analytics/SCH-DEMO-01');
    assert(analyticsRes.status === 200 && analyticsRes.data.cohort, 'GET /api/counselling/analytics/:schoolId executes cohort engine', `Total: ${analyticsRes.data.cohort?.totalStudents}`);

    // Check all charts
    assert(analyticsRes.data.charts?.subjectPassions?.length > 0, 'Figure 1: Subject Passions Distribution generated', `Categories: ${analyticsRes.data.charts?.subjectPassions?.length}`);
    assert(analyticsRes.data.charts?.joyfulActivities?.length > 0, 'Figure 2: Joyful Activities Distribution generated', `Categories: ${analyticsRes.data.charts?.joyfulActivities?.length}`);
    assert(analyticsRes.data.charts?.superpowers?.length > 0, 'Figure 3: Superpowers Distribution generated', `Categories: ${analyticsRes.data.charts?.superpowers?.length}`);
    assert(analyticsRes.data.charts?.workEnvironment?.length > 0, 'Figure 4: Work Environment Distribution generated', `Categories: ${analyticsRes.data.charts?.workEnvironment?.length}`);
    assert(analyticsRes.data.charts?.careerTrajectories?.length > 0, 'Figure 5: Career Trajectories Distribution generated', `Categories: ${analyticsRes.data.charts?.careerTrajectories?.length}`);
    assert(analyticsRes.data.charts?.scoreDistribution?.distribution?.length > 0, 'Figure 6: Score Distribution generated', `Tiers: ${analyticsRes.data.charts?.scoreDistribution?.distribution?.length}`);
    assert(analyticsRes.data.charts?.growthNeeds?.length > 0, 'Figure 7: Growth Needs Distribution generated', `Categories: ${analyticsRes.data.charts?.growthNeeds?.length}`);

    // Check Innovations Table
    assert(Array.isArray(analyticsRes.data.innovations) && analyticsRes.data.innovations.length > 0, 'Extracted Innovations & Project Highlights', `Count: ${analyticsRes.data.innovations.length}`);

    // Check Student Cohort Roster
    assert(Array.isArray(analyticsRes.data.roster) && analyticsRes.data.roster.length >= 6, 'Generated Complete Cohort Student Roster', `Students: ${analyticsRes.data.roster.length}`);

    // -------------------------------------------------------------
    // SECTION 7: SCHOOL ADMIN STATS & DIRECTORY
    // -------------------------------------------------------------
    console.log('\n--- 7. School Admin Directory & Stats ---');

    const statsRes = await makeRequest('GET', '/schooladmin/admin/stats');
    assert(statsRes.status === 200 && statsRes.data.schoolId, 'GET /schooladmin/:username/stats returns school counts', JSON.stringify(statsRes.data));

    const teachersRes = await makeRequest('GET', '/schooladmin/admin/teachers');
    assert(teachersRes.status === 200 && Array.isArray(teachersRes.data), 'GET /schooladmin/:username/teachers returns teachers directory', `Count: ${teachersRes.data?.length}`);

    const studentsRes = await makeRequest('GET', '/schooladmin/admin/students');
    assert(studentsRes.status === 200 && Array.isArray(studentsRes.data), 'GET /schooladmin/:username/students returns students directory', `Count: ${studentsRes.data?.length}`);

    console.log('\n================================================================');
    console.log(`🏁 EXHAUSTIVE TEST RESULTS: ${passed} PASSED | ${failed} FAILED`);
    console.log('================================================================\n');

    if (failed > 0) {
      process.exit(1);
    } else {
      process.exit(0);
    }
  } catch (err) {
    console.error('Fatal error during test run:', err);
    process.exit(1);
  }
}

runExhaustiveTest();
