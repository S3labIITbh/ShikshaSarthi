const http = require('http');

function request(options, data = null) {
  return new Promise((resolve, reject) => {
    const req = http.request(options, (res) => {
      let body = [];
      res.on('data', (chunk) => body.push(chunk));
      res.on('end', () => {
        const raw = Buffer.concat(body);
        let parsed;
        try {
          parsed = JSON.parse(raw.toString('utf8'));
        } catch (e) {
          parsed = raw;
        }
        resolve({
          status: res.statusCode,
          headers: res.headers,
          data: parsed,
          raw,
        });
      });
    });

    req.on('error', reject);

    if (data) {
      if (typeof data === 'object') {
        req.setHeader('Content-Type', 'application/json');
        req.write(JSON.stringify(data));
      } else {
        req.write(data);
      }
    }

    req.end();
  });
}

async function runTests() {
  console.log('🧪 Starting End-to-End Exam Results & Marksheet Verification...\n');
  let passed = 0;
  let failed = 0;

  function assert(desc, condition, detail = '') {
    if (condition) {
      console.log(`✅ PASS: ${desc}`);
      passed++;
    } else {
      console.error(`❌ FAIL: ${desc} ${detail}`);
      failed++;
    }
  }

  try {
    // 1. GET all exams
    const listRes = await request({
      hostname: 'localhost',
      port: 5000,
      path: '/api/exam-results',
      method: 'GET',
    });
    assert('GET /api/exam-results returns status 200', listRes.status === 200);
    assert('Returns at least 3 exams (July, Aug, Sept)', listRes.data.count >= 3);

    // 2. GET July exam details
    const julyRes = await request({
      hostname: 'localhost',
      port: 5000,
      path: '/api/exam-results/EXAM-2026-12B-JULY',
      method: 'GET',
    });
    assert('GET July exam returns 200', julyRes.status === 200);
    assert('July exam has 100 students', julyRes.data.data?.studentScores?.length === 100);
    assert('July exam max marks per subject is 20', julyRes.data.data?.maxMarksPerSubject === 20);
    assert('July exam total max marks is 100', julyRes.data.data?.totalMaxMarks === 100);

    // 3. GET August exam details
    const augRes = await request({
      hostname: 'localhost',
      port: 5000,
      path: '/api/exam-results/EXAM-2026-12B-AUG',
      method: 'GET',
    });
    assert('GET Aug exam returns 200', augRes.status === 200);
    assert('Aug exam has 100 students', augRes.data.data?.studentScores?.length === 100);
    assert('Aug exam max marks per subject is 25', augRes.data.data?.maxMarksPerSubject === 25);
    assert('Aug exam total max marks is 125', augRes.data.data?.totalMaxMarks === 125);

    // 4. GET Quarterly exam details
    const qRes = await request({
      hostname: 'localhost',
      port: 5000,
      path: '/api/exam-results/EXAM-2026-12B-QUARTERLY',
      method: 'GET',
    });
    assert('GET Quarterly exam returns 200', qRes.status === 200);
    assert('Quarterly exam has 100 students', qRes.data.data?.studentScores?.length === 100);
    assert('Quarterly exam max marks per subject is 50', qRes.data.data?.maxMarksPerSubject === 50);
    assert('Quarterly exam total max marks is 250', qRes.data.data?.totalMaxMarks === 250);

    // 5. Test Teacher Live Edit / PUT /api/exam-results/:id
    const currentAugScores = augRes.data.data.studentScores;
    // Modify student 1 marks
    const student1 = { ...currentAugScores[0] };
    student1.marks.hindi = 20; // was 10
    currentAugScores[0] = student1;

    const putRes = await request(
      {
        hostname: 'localhost',
        port: 5000,
        path: '/api/exam-results/EXAM-2026-12B-AUG',
        method: 'PUT',
      },
      {
        studentScores: currentAugScores,
      }
    );
    assert('PUT /api/exam-results/EXAM-2026-12B-AUG returns 200', putRes.status === 200);
    const updatedStudent1 = putRes.data.data?.studentScores?.find((s) => s.rollNo === '12201');
    assert('Student 1 Total marks recalculated (85 + 10 = 95)', updatedStudent1?.totalMarks === 95);
    assert('Student 1 Percentage recalculated (95/125 = 76%)', updatedStudent1?.percentage === 76);
    assert('Student 1 Division is I', updatedStudent1?.division === 'I');

    // Revert student 1 mark back to 10
    student1.marks.hindi = 10;
    currentAugScores[0] = student1;
    await request(
      {
        hostname: 'localhost',
        port: 5000,
        path: '/api/exam-results/EXAM-2026-12B-AUG',
        method: 'PUT',
      },
      { studentScores: currentAugScores }
    );
    console.log('🔄 Reverted student 1 mark to original 10');

    // 6. Test Creating a Brand New Exam (+ Create New Exam feature for 2026/2027)
    const newExamPayload = {
      examName: 'Class XII – Unit Test 3 (Nov-26)',
      schoolId: 'SCH-DEMO-01',
      classId: 'CLS-12B',
      className: '12',
      section: 'B',
      academicYear: '2026',
      examType: 'unit_test_3',
      month: 'November',
      maxMarksPerSubject: 25,
      totalMaxMarks: 125,
    };
    const createRes = await request(
      {
        hostname: 'localhost',
        port: 5000,
        path: '/api/exam-results',
        method: 'POST',
      },
      newExamPayload
    );
    assert('POST /api/exam-results returns 201 Created', createRes.status === 201);
    const createdExamId = createRes.data.data?.examId;
    assert('Created exam automatically enrolled 100 students from Class CLS-12B', createRes.data.data?.studentScores?.length === 100);

    // 7. Test Adding a new student to the created exam
    const addStudentRes = await request(
      {
        hostname: 'localhost',
        port: 5000,
        path: `/api/exam-results/${createdExamId}/students`,
        method: 'POST',
      },
      {
        rollNo: '12299',
        studentName: 'Test Student 99',
        stream: 'Maths',
        vocationalTrade: 'Media & Entertainment',
      }
    );
    assert('POST /api/exam-results/:id/students returns 201', addStudentRes.status === 201);
    assert('Exam now has 101 students', addStudentRes.data.data?.studentScores?.length === 101);

    // 8. Test Removing student from exam
    const delStudentRes = await request({
      hostname: 'localhost',
      port: 5000,
      path: `/api/exam-results/${createdExamId}/students/12299`,
      method: 'DELETE',
    });
    assert('DELETE student returns 200', delStudentRes.status === 200);
    assert('Exam restored to 100 students', delStudentRes.data.data?.studentScores?.length === 100);

    // Clean up temporary exam
    await request({
      hostname: 'localhost',
      port: 5000,
      path: `/api/exam-results/${createdExamId}`,
      method: 'DELETE',
    });
    console.log('🧹 Cleaned up temporary test exam');

    // 9. Test Student Report Card across all terms
    const studentReportRes = await request({
      hostname: 'localhost',
      port: 5000,
      path: '/api/exam-results/student/12201',
      method: 'GET',
    });
    assert('GET /api/exam-results/student/12201 returns 200', studentReportRes.status === 200);
    assert('Returns at least 3 exam reports for student 12201', studentReportRes.data.count >= 3);
    assert('Student report includes July, Aug, and Sept', studentReportRes.data.data.some((r) => r.month === 'July') && studentReportRes.data.data.some((r) => r.month === 'August') && studentReportRes.data.data.some((r) => r.month === 'September'));

    // 10. Test Excel Export Endpoint
    const excelRes = await request({
      hostname: 'localhost',
      port: 5000,
      path: '/api/exam-results/EXAM-2026-12B-JULY/export-excel',
      method: 'GET',
    });
    assert('GET /api/exam-results/:id/export-excel returns 200', excelRes.status === 200);
    assert('Content-Type is spreadsheetml.sheet', excelRes.headers['content-type']?.includes('spreadsheetml.sheet'));
    assert('File size is greater than 10KB', excelRes.raw.length > 10000);

    console.log(`\n========================================`);
    console.log(`Results: ${passed} passed, ${failed} failed`);
    console.log(`========================================\n`);

    if (failed > 0) process.exit(1);
  } catch (err) {
    console.error('Test run failed with error:', err);
    process.exit(1);
  }
}

runTests();
