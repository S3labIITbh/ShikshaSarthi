/**
 * Comprehensive Automated Verification Script for ShikshaSarthi + Counselling Tutor Integration
 * Tests all endpoints: Auth, Class Attendance, Student Discovery/Assessment, Teacher Roster/Evaluation,
 * Comprehensive Report, and Cohort Analytics.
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

async function runTests() {
  console.log('====================================================');
  console.log('🚀 STARTING COMPREHENSIVE E2E VERIFICATION SUITE');
  console.log('====================================================\n');
  let passed = 0;
  let failed = 0;

  function assert(condition, message, details = '') {
    if (condition) {
      console.log(`  ✅ [PASS] ${message}`);
      passed++;
    } else {
      console.error(`  ❌ [FAIL] ${message} - ${details}`);
      failed++;
    }
  }

  try {
    // 1. Authentications
    console.log('1. Testing User Authentication across all roles...');
    
    // Student 101 login
    const stuRes = await makeRequest('POST', '/students/login', {
      studentId: 'STU-2026-101',
      password: 'password123'
    });
    assert(stuRes.status === 200 && (stuRes.data.token || stuRes.data.student), 'Student 101 Login (Aarav Verma)', JSON.stringify(stuRes.data));
    const studentToken = stuRes.data.token;
    const student101Id = stuRes.data.student?.studentId || 'STU-2026-101';

    // Student 102 login
    const stu2Res = await makeRequest('POST', '/students/login', {
      studentId: 'STU-2026-102',
      password: 'password123'
    });
    assert(stu2Res.status === 200 && (stu2Res.data.token || stu2Res.data.student), 'Student 102 Login (Priya Patel)', JSON.stringify(stu2Res.data));

    // Teacher login
    const teacherRes = await makeRequest('POST', '/teachers/login', {
      teacherId: 'teacher1',
      password: 'password123'
    });
    assert(teacherRes.status === 200 && (teacherRes.data.token || teacherRes.data.teacher), 'Teacher Login (Dr. Anita Deshmukh)', JSON.stringify(teacherRes.data));
    const teacherToken = teacherRes.data.token;
    const teacherId = 'teacher1';

    // School Admin login
    const adminRes = await makeRequest('POST', '/schooladmin/login', {
      username: 'admin',
      password: 'password123'
    });
    assert(adminRes.status === 200 && (adminRes.data.token || adminRes.data.schoolAdmin), 'School Admin Login (admin)', JSON.stringify(adminRes.data));
    const adminToken = adminRes.data.token;

    console.log('\n2. Testing Attendance Management & DO Office Reports...');
    
    // Get class attendance monthly summary for Class 10A (October 2026)
    const classId = 'CLS-10A';
    const monthlySumRes = await makeRequest('GET', `/api/attendance/class/${classId}/monthly-summary?year=2026&month=10`, null, teacherToken);
    assert(monthlySumRes.status === 200 && monthlySumRes.data.students?.length > 0, 'Class Monthly Summary for Oct 2026', `Students count: ${monthlySumRes.data.students?.length}`);
    
    const lowAtt = monthlySumRes.data.students?.filter(s => (s.attendance && s.attendance.percentage < 75) || s.statusIndicator === 'low_attendance');
    assert(lowAtt && lowAtt.length >= 1, 'DO Warning Flag: Detected students with < 75% low attendance', `Found: ${lowAtt?.length} (${lowAtt.map(s => s.name + ': ' + s.attendance.percentage + '%').join(', ')})`);
    
    const needsSupport = monthlySumRes.data.students?.filter(s => s.statusIndicator === 'needs_academic_support');
    assert(needsSupport && needsSupport.length >= 1, 'DO Warning Flag: Detected students needing academic support (< 40% quiz avg)', `Found: ${needsSupport?.length} (${needsSupport.map(s => s.name).join(', ')})`);

    // Test bulk attendance save for today
    const bulkAttRes = await makeRequest('POST', '/api/attendance/bulk', {
      classId: classId,
      dateString: '2026-10-27',
      records: [
        { studentId: student101Id, status: 'present', remarks: 'Active participation' }
      ]
    }, teacherToken);
    assert(bulkAttRes.status === 200 && (bulkAttRes.data.success || bulkAttRes.data.ok), 'Save Single-Day Bulk Attendance Register', JSON.stringify(bulkAttRes.data));

    console.log('\n3. Testing Career Discovery Questionnaire (Part 1)...');
    
    // Submit Questionnaire for Student 104 (Ananya Singh)
    const stu4Res = await makeRequest('POST', '/students/login', {
      studentId: 'STU-2026-104',
      password: 'password123'
    });
    const stu4Id = stu4Res.data.student?.studentId || 'STU-2026-104';

    const qSubmitRes = await makeRequest('POST', `/api/counselling/student/${stu4Id}/questionnaire`, {
      responses: [
        { questionId: 'q1', question: 'What are your favorite subjects?', answer: 'Mathematics, Physics, Computer Science', category: 'subjects' },
        { questionId: 'q2', question: 'What is your dream career?', answer: 'Artificial Intelligence Scientist at IIT Bhilai or ISRO', category: 'career' },
        { questionId: 'q3', question: 'What are your key hobbies?', answer: 'Coding, Robotics, Model Building', category: 'hobbies' },
        { questionId: 'q4', question: 'What are your biggest superpowers?', answer: 'Curiosity, Complex Problem Solving, Persistence', category: 'superpowers' },
        { questionId: 'q5', question: 'Describe any academic or practical achievements you have made.', answer: 'Won State Science Olympiad, built autonomous Arduino rover', category: 'proof' }
      ],
      status: 'completed'
    }, studentToken);
    assert(qSubmitRes.status === 200 && qSubmitRes.data.questionnaire, 'Submit Questionnaire for Student STU-2026-104', JSON.stringify(qSubmitRes.data));

    console.log('\n4. Testing Career Aptitude Assessment (Part 2)...');
    
    // Submit Assessment for Student 104
    const assessSubmitRes = await makeRequest('POST', `/api/counselling/student/${stu4Id}/assessment`, {
      responses: [
        { questionId: 1, question: 'Pattern recognition logic', selectedAnswer: 'B', isCorrect: true, domain: 'Logical' },
        { questionId: 2, question: 'Algebraic sequence test', selectedAnswer: 'C', isCorrect: true, domain: 'Numerical' },
        { questionId: 3, question: 'Spatial mental rotation', selectedAnswer: 'A', isCorrect: true, domain: 'Spatial' },
        { questionId: 4, question: 'Verbal reasoning comprehension', selectedAnswer: 'D', isCorrect: true, domain: 'Verbal' },
        { questionId: 5, question: 'Scientific causality deductions', selectedAnswer: 'A', isCorrect: true, domain: 'Scientific' }
      ],
      score: 5,
      totalQuestions: 5,
      status: 'completed'
    }, studentToken);
    assert(assessSubmitRes.status === 200 && assessSubmitRes.data.assessment, 'Submit Aptitude Assessment for Student STU-2026-104', JSON.stringify(assessSubmitRes.data));

    console.log('\n5. Testing Teacher Counselling Roster & Evaluation (Part 3)...');
    
    // Get Teacher's Student Roster
    const rosterRes = await makeRequest('GET', `/api/counselling/teacher/${teacherId}/students`, null, teacherToken);
    assert(rosterRes.status === 200 && rosterRes.data.students?.length > 0, 'Fetch Teacher Counselling Roster', `Students: ${rosterRes.data.students?.length}`);
    
    // Teacher Evaluates Student 104
    const evalRes = await makeRequest('POST', `/api/counselling/teacher/${teacherId}/evaluate/${stu4Id}`, {
      ratings: {
        'Academic Diligence': 5,
        'Problem Solving Ability': 5,
        'Curiosity & Innovation': 5,
        'Teamwork & Communication': 4,
        'Resilience Under Challenge': 5
      },
      strongestAreas: ['Logical Reasoning', 'Mathematics', 'Computer Science'],
      interestedAreas: ['Artificial Intelligence', 'Robotics', 'Space Technology'],
      workingStyle: 'Investigative & Problem Solver',
      comment: 'Ananya exhibits extraordinary intellectual rigor and analytical stamina. Recommend Science (PCM) with advanced computing.'
    }, teacherToken);
    assert(evalRes.status === 200 && evalRes.data.feedback, 'Teacher Evaluation Submission for STU-2026-104', JSON.stringify(evalRes.data));

    console.log('\n6. Testing Student Career Report & Unified Engine...');
    
    // Fetch Comprehensive Report for Aarav Verma (STU-2026-101)
    const reportRes = await makeRequest('GET', `/api/counselling/student/${student101Id}/report`, null, studentToken);
    assert(reportRes.status === 200 && reportRes.data.student, 'Fetch Student Unified Report (Aarav Verma)', `Student: ${reportRes.data.student?.name}`);
    assert(reportRes.data.questionnaire !== null, 'Verified Questionnaire Included in Report', `Status: ${reportRes.data.questionnaire?.status}`);
    assert(reportRes.data.assessment !== null, 'Verified Assessment Included in Report', `Score: ${reportRes.data.assessment?.score}`);
    assert(reportRes.data.feedback !== null, 'Verified Teacher Feedback Included in Report', `Working Style: ${reportRes.data.feedback?.workingStyle}`);

    console.log('\n7. Testing School Admin / Cohort Analytics Engine...');
    
    // School Admin Cohort Analytics
    const schoolId = 'SCH-DEMO-01';
    const analyticsRes = await makeRequest('GET', `/api/counselling/analytics/${schoolId}`, null, adminToken);
    assert(analyticsRes.status === 200 && analyticsRes.data.cohort, 'Fetch Cohort Analytics for School SCH-DEMO-01', `Total Students: ${analyticsRes.data.cohort?.totalStudents}`);
    assert(analyticsRes.data.charts?.subjectPassions && analyticsRes.data.charts.subjectPassions.length > 0, 'Figure 1: Subject Passions Distribution Generated', `Count: ${analyticsRes.data.charts.subjectPassions.length}`);
    assert(analyticsRes.data.charts?.scoreDistribution?.distribution, 'Figure 6: Score Distribution Calculated', `Count: ${analyticsRes.data.charts?.scoreDistribution?.distribution?.length}`);
    assert(analyticsRes.data.innovations && analyticsRes.data.innovations.length > 0, 'Innovations & Interventions Identified', `Count: ${analyticsRes.data.innovations.length}`);
    assert(analyticsRes.data.roster && analyticsRes.data.roster.length > 0, 'Cohort Student Roster Computed', `Count: ${analyticsRes.data.roster.length}`);

    console.log('\n====================================================');
    console.log(`🏁 VERIFICATION COMPLETE: ${passed} PASSED | ${failed} FAILED`);
    console.log('====================================================\n');

    if (failed > 0) {
      process.exit(1);
    } else {
      process.exit(0);
    }
  } catch (err) {
    console.error('Fatal error during verification test:', err);
    process.exit(1);
  }
}

runTests();
