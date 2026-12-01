const http = require('http');

function get(path) {
  return new Promise((resolve, reject) => {
    http
      .get({ hostname: 'localhost', port: 5000, path }, (res) => {
        let body = [];
        res.on('data', (c) => body.push(c));
        res.on('end', () => {
          try {
            resolve({ status: res.statusCode, data: JSON.parse(Buffer.concat(body).toString('utf8')) });
          } catch (e) {
            resolve({ status: res.statusCode, raw: Buffer.concat(body).toString('utf8') });
          }
        });
      })
      .on('error', reject);
  });
}

async function run() {
  console.log('🔬 Testing Deep Academic Performance & Attendance Analytics API...\n');
  let passed = 0;
  let failed = 0;

  function assert(title, cond) {
    if (cond) {
      console.log(`✅ PASS: ${title}`);
      passed++;
    } else {
      console.error(`❌ FAIL: ${title}`);
      failed++;
    }
  }

  const res = await get('/api/academic-analytics/class/CLS-12B');
  assert('API returns 200 OK', res.status === 200);
  assert('Response has success: true', res.data?.success === true);
  assert('Total 100 students returned in profiles', res.data?.studentProfiles?.length === 100);
  assert('Total 100 points in correlationData', res.data?.correlationData?.length === 100);

  // Check Spider Radar data
  const spider = res.data?.classAverageSpider;
  assert('Class average spider has 6 subjects', spider?.length === 6);
  assert('Spider chart includes Hindi', spider.some((s) => s.subject.includes('Hindi')));
  assert('Spider chart includes Vocational/Media', spider.some((s) => s.subject.includes('Media') || s.subject.includes('Health') || s.subject.includes('Vocational')));
  assert('Spider chart includes Physics', spider.some((s) => s.subject.includes('Physics')));
  assert('Spider chart includes Chemistry', spider.some((s) => s.subject.includes('Chemistry')));
  assert('Spider chart includes Maths / Bio', spider.some((s) => s.subject.includes('Math') || s.subject.includes('Bio')));
  assert('Spider chart includes English', spider.some((s) => s.subject.includes('English')));

  // Check Student Profile details
  const student1 = res.data?.studentProfiles?.find((s) => s.rollNo === '12201');
  assert('Found student 12201 (Diksha Patel)', student1 !== undefined);
  assert('Student has 186 school days tracked', student1?.attendance?.totalDays === 186);
  assert('Student has attendance rate calculated', typeof student1?.attendance?.attendanceRate === 'number');
  assert('Student has spider chart with 6 axes', student1?.spiderChartData?.length === 6);
  assert('Student has strongest subject identified', student1?.strongestSubject?.name !== undefined);
  assert('Student has weakest subject identified', student1?.weakestSubject?.name !== undefined);
  assert('Student has pedagogical recommendation', student1?.recommendation?.length > 10);
  assert('Student has trajectory computed', typeof student1?.trajectory === 'string');

  // Check At-Risk Truancy student
  const truancyStudent = res.data?.studentProfiles?.find((s) => s.attendance.attendanceRate < 75);
  assert('Identifies students with critical attendance (<75%)', truancyStudent !== undefined);
  assert('Truancy student flagged with risk tier', truancyStudent?.riskTier.includes('Risk'));

  // Check Subject Insights
  const subjectInsights = res.data?.subjectInsights;
  assert('Subject insights has 6 subjects', subjectInsights?.length >= 6);
  const phyInsight = subjectInsights?.find((s) => s.key === 'physics');
  assert('Physics insight includes teacher Mrs. Sapana Soni or faculty', phyInsight?.teacher !== undefined);
  assert('Physics insight includes failure count and student list', typeof phyInsight?.failed === 'number' && Array.isArray(phyInsight?.failedStudentList));

  // Check Summary Metrics
  const metrics = res.data?.summaryMetrics;
  assert('Summary metrics totalEnrolled is 100', metrics?.totalEnrolled === 100);
  assert('Summary metrics averageAttendance is valid %', metrics?.averageAttendance >= 70 && metrics?.averageAttendance <= 100);
  assert('Summary metrics averageAcademicScore is valid %', metrics?.averageAcademicScore >= 30 && metrics?.averageAcademicScore <= 80);

  console.log(`\n========================================`);
  console.log(`Analytics API Tests: ${passed} passed, ${failed} failed`);
  console.log(`========================================\n`);

  if (failed > 0) process.exit(1);
}

run().catch((e) => {
  console.error(e);
  process.exit(1);
});
