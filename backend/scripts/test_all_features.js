const assert = require("node:assert/strict");
const { spawn, execFile } = require("node:child_process");
const { once } = require("node:events");
const fs = require("node:fs/promises");
const net = require("node:net");
const os = require("node:os");
const path = require("node:path");
const { setTimeout: delay } = require("node:timers/promises");
const { promisify } = require("node:util");
const { randomUUID } = require("node:crypto");
const { test } = require("node:test");
const mongoose = require("mongoose");

const run = promisify(execFile);
const root = path.resolve(__dirname, "../..");
const host = "127.0.0.1";
const password = "LocalIntegrationFixture42!";
const workbook = process.env.INTEGRATION_WORKBOOK;
const key = require("../data/counsellingKey.json");

async function freePort() {
  const server = net.createServer();
  server.listen(0, host);
  await once(server, "listening");
  const { port } = server.address();
  await new Promise((resolve, reject) => server.close((err) => err ? reject(err) : resolve()));
  return port;
}

async function stop(child) {
  if (!child?.pid || child.exitCode !== null || child.signalCode !== null) return;
  const exited = once(child, "exit");
  child.kill();
  await exited;
}

async function seed() {
  const { schools: School, classes: Class, students: Student, teachers: Teacher, schoolAdmins: Admin } =
    require("../sync/modelRegistry").SYNC_MODELS;
  await School.create([
    { schoolId: "SCHOOL-A", schoolName: "Integration School A", location: "Test" },
    { schoolId: "SCHOOL-B", schoolName: "Integration School B", location: "Test" },
  ]);
  await Teacher.create([
    { teacherId: "teacher-a", schoolId: "SCHOOL-A", name: "Teacher A", password },
    { teacherId: "other-a", schoolId: "SCHOOL-A", name: "Teacher A2", password },
    { teacherId: "teacher-b", schoolId: "SCHOOL-B", name: "Teacher B", password },
  ]);
  await Admin.create([
    { username: "admin-a", schoolId: "SCHOOL-A", name: "Admin A", password },
    { username: "admin-b", schoolId: "SCHOOL-B", name: "Admin B", password },
  ]);
  await Student.create([
    { studentId: "student-a", schoolId: "SCHOOL-A", name: "Student A", password, class: "10", classes: ["class-a"] },
    { studentId: "student-a2", schoolId: "SCHOOL-A", name: "Student A2", password, class: "10", classes: ["class-a"] },
    { studentId: "student-b", schoolId: "SCHOOL-B", name: "Student B", password, class: "10", classes: ["class-b"] },
  ]);
  await Class.create([
    { classId: "class-a", schoolId: "SCHOOL-A", teacherId: "teacher-a", className: "10", subject: "Science", students: ["student-a", "student-a2"] },
    { classId: "class-b", schoolId: "SCHOOL-B", teacherId: "teacher-b", className: "10", subject: "Science", students: ["student-b"] },
    { classId: "class-xii", schoolId: "SCHOOL-A", teacherId: "teacher-a", className: "12", subject: "Science", section: "B" },
  ]);
}

test("Academic feature integration", { timeout: 120000 }, async (t) => {
  const temp = await fs.mkdtemp(path.join(os.tmpdir(), "shiksha-integration-"));
  let mongo;
  let backend;
  let backendLog = "";
  try {
    const db = path.join(temp, "db");
    await fs.mkdir(db);
    const mongoPort = await freePort();
    const port = await freePort();
    const mongoUri = `mongodb://${host}:${mongoPort}/integration`;
    const env = {
      ...process.env,
      PORT: String(port),
      BACKEND_HOST: host,
      USE_LOCAL_DB: "true",
      MONGO_URI_LOCAL: mongoUri,
      MONGO_URI: mongoUri,
      SYNC_AUTO_ENABLED: "false",
      AWS_SYNC_ENABLED: "false",
      BACKUP_ENABLED: "false",
      CLOUDINARY_ENABLED: "false",
      AI_HINTS_ENABLED: "false",
      APP_STATE_DIR: temp,
      UPLOAD_ROOT: path.join(temp, "uploads"),
      FRONTEND_DIST_DIR: path.join(root, "dist"),
      JWT_SECRET: randomUUID(),
      SYNC_API_KEY: randomUUID(),
    };
    mongo = spawn(process.env.MONGOD_BINARY || "mongod", [
      "--bind_ip", host, "--port", String(mongoPort), "--dbpath", db,
    ], { stdio: "ignore" });
    await once(mongo, "spawn");
    mongoose.plugin(require("../utils/syncMetadataPlugin"));
    await mongoose.connect(mongoUri, { serverSelectionTimeoutMS: 10000 });
    await seed();

    backend = spawn(process.execPath, ["backend/index.js"], { cwd: root, env });
    for (const stream of [backend.stdout, backend.stderr]) {
      stream.on("data", (chunk) => { backendLog = (backendLog + chunk).slice(-4000); });
    }
    const base = `http://${host}:${port}`;
    for (let attempt = 0; ; attempt++) {
      try {
        const health = await fetch(base + "/health");
        if (health.ok && (await health.json()).database === "connected") break;
      } catch {}
      if (attempt === 100 || backend.exitCode !== null) throw new Error("Backend failed to start");
      await delay(100);
    }

    async function request(method, route, expected, { token, body, binary = false } = {}) {
      const response = await fetch(base + route, {
        method,
        headers: {
          ...(body === undefined ? {} : { "Content-Type": "application/json" }),
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: body === undefined ? undefined : JSON.stringify(body),
      });
      assert.equal(response.status, expected, `${method} ${route}${response.status !== expected ? ": " + await response.text() : ""}`);
      return binary ? Buffer.from(await response.arrayBuffer()) : response.json();
    }

    const login = async (route, id) => (await request("POST", route, 200, { body: { ...id, password } })).token;
    const teacher = await login("/teachers/login", { teacherId: "teacher-a" });
    const peerTeacher = await login("/teachers/login", { teacherId: "other-a" });
    const admin = await login("/schooladmin/login", { username: "admin-a" });
    const foreignAdmin = await login("/schooladmin/login", { username: "admin-b" });
    const student = await login("/students/login", { studentId: "student-a" });
    const ct = "/api/counselling/ct";
    const attendance = "/api/attendance";
    const marks = "/api/exam-results";
    const analytics = "/api/academic-analytics/class/class-a";
    const ownAttendance = attendance + "/student/student-a/monthly?year=2020&month=10";
    const day = "2020-10-15";
    const summary = attendance + "/class/class-a/monthly-summary?year=2020&month=10";
    const bulk = { classId: "class-a", dateString: day, teacherId: "other-a", records: [{ studentId: "student-a", status: "absent" }] };
    let examId;

    await t.test("Role, class, and school boundaries", async () => {
      for (const route of ["/api/classes?schoolId=SCHOOL-A", "/classes/class-a/students", summary, ownAttendance,
        marks + "?classId=class-a", marks + "/student/student-a", analytics, ct + "/students", "/sync/download", "/sync/pending"]) {
        await request("GET", route, 401);
      }
      for (const token of [peerTeacher, foreignAdmin]) {
        await request("GET", summary, 404, { token });
        await request("GET", analytics, 404, { token });
        assert.equal((await request("GET", marks + "?classId=class-a", 200, { token })).count, 0);
      }
      await request("POST", attendance + "/bulk", 401, { body: bulk });
      await request("POST", attendance + "/bulk", 403, { token: student, body: bulk });
      await request("POST", attendance + "/bulk", 404, { token: peerTeacher, body: bulk });
      await request("GET", marks + "/student/student-a2", 403, { token: student });
      await request("POST", "/api/auth/admin/reset-student-password", 401, { body: { studentId: "student-a" } });
      await request("POST", "/api/auth/admin/reset-student-password", 404, { token: foreignAdmin, body: { studentId: "student-a" } });
      await request("POST", "/api/auth/change-password", 403, { token: student, body: { newPassword: password } });
      await request("GET", attendance + "/student/student-a2/monthly", 403, { token: student });
      await request("POST", "/classes/class-a/students", 404, { token: teacher, body: { studentId: "student-b" } });
      assert.deepEqual((await request("GET", "/api/classes?teacherId=teacher-a", 200, { token: teacher }))
        .map((c) => c.classId).sort(), ["class-a", "class-xii"]);
    });

    await t.test("Counselling form validation, scoring, reporting and reset", async () => {
      const profile = ct + "/students/student-a";
      const studentPath = ct + "/student/student-a";
      await request("GET", profile, 404, { token: foreignAdmin });
      await request("GET", ct + "/student/student-a2/status", 403, { token: student });
      await request("POST", profile + "/profile", 201, { token: teacher, body: { dob: "2010-03-01" } });
      for (const [route, token, body] of [
        [studentPath + "/questionnaire", student, { responses: [] }],
        [studentPath + "/assessment", student, { answers: [] }],
        [profile + "/feedback", teacher, { ratings: [] }],
      ]) {
        await request("POST", route, 400, { token, body });
      }
      const responses = Object.entries(key.questionnaire).map(([questionId, options]) => {
        const choice = Object.keys(options)[0];
        const rule = key.questionnaireRules[questionId];
        const answer = rule.maxSelections ? [choice] : rule.needsDetail.includes(choice)
          ? { choice, detail: "A fictional example for the integration test" } : choice;
        return { questionId, answer };
      });
      await request("POST", studentPath + "/questionnaire", 400, { token: student, body: { responses: responses.slice(1) } });
      const submit = () => fetch(base + studentPath + "/questionnaire", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${student}` },
        body: JSON.stringify({ responses }),
      });
      const submissions = await Promise.all([submit(), submit()]);
      assert.deepEqual(submissions.map((response) => response.status).sort(), [201, 409]);
      await Promise.all(submissions.map((response) => response.arrayBuffer()));
      const answers = key.assessment.map((question, i) => ({
        questionId: question.id, selectedAnswer: i % 2 ? question.correctAnswer : question.correctAnswerHi,
      }));
      const grade = await request("POST", studentPath + "/assessment", 201, { token: student, body: { answers, score: 0 } });
      assert.equal(grade.score, key.assessment.length);
      const feedback = {
        ratings: Object.keys(key.teacherRatings).map((questionId) => ({ questionId, rating: 4 })),
        strongestAreas: [key.feedbackChoices.tf8.options[0]],
        interestedAreas: [key.feedbackChoices.tf9.options[0]],
        workingStyle: key.feedbackChoices.tf10.options[0],
      };
      await request("POST", profile + "/feedback", 401, { token: admin, body: feedback });
      await request("POST", profile + "/feedback", 201, { token: teacher, body: feedback });
      const report = await request("GET", profile, 200, { token: admin });
      assert.equal(report.student.feedbackStatus, "completed");
      assert.equal(report.student.assessmentResponse.score, key.assessment.length);
      await request("GET", ct + "/analytics", 200, { token: admin });
      const monthly = await request("GET", summary, 200, { token: admin });
      assert.equal(monthly.students.find((row) => row.studentId === "student-a").counsellingStatus, "complete");
      const exported = await fetch(base + "/sync/download?collections=counsellingAssessments", {
        headers: { "X-Sync-Key": env.SYNC_API_KEY },
      });
      assert.equal(exported.status, 200);
      assert.equal((await exported.json()).collections.counsellingAssessments.length, 1);
      await request("DELETE", profile, 200, { token: teacher });
      const reset = await request("GET", studentPath + "/status", 200, { token: student });
      assert.equal(reset.student.assessmentStatus, "not_started");
      assert.equal(reset.student.questionnaireStatus, "not_started");
      assert.equal(reset.student.feedbackStatus, "not_started");
      await request("POST", studentPath + "/assessment", 201, { token: student, body: { answers: answers.slice(0, 1) } });
    });

    await t.test("Attendance validation, re-marking and authorized reports", async () => {
      await request("POST", attendance + "/bulk", 400, { token: teacher, body: { ...bulk, dateString: "2026-02-30" } });
      await request("POST", attendance + "/bulk", 400, {
        token: teacher, body: { ...bulk, records: [{ studentId: "student-b", status: "present" }] },
      });
      await request("POST", attendance + "/bulk", 200, { token: teacher, body: bulk });
      await request("POST", attendance + "/bulk", 200, {
        token: teacher, body: { ...bulk, records: [{ studentId: "student-a", status: "present" }] },
      });
      const daily = await request("GET", attendance + "/class/class-a?dateString=" + day, 200, { token: teacher });
      assert.equal(daily.records.length, 1);
      assert.equal(daily.records[0].status, "present");
      assert.equal(daily.records[0].teacherId, "teacher-a");
      assert.equal((await request("GET", ownAttendance, 200, { token: student })).percentage, 100);
      const monthly = await request("GET", summary, 200, { token: admin });
      assert.equal(monthly.students.find((row) => row.studentId === "student-a2").attendance.percentage, null);
      assert.equal(monthly.students.find((row) => row.studentId === "student-a").counsellingStatus, "in_progress");

      const original = daily.records[0];
      const legacyId = new mongoose.Types.ObjectId().toString();
      const synced = await fetch(base + "/sync/upload", {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-Sync-Key": env.SYNC_API_KEY },
        body: JSON.stringify({ collections: { attendances: [{
          ...original, _id: legacyId, status: "late",
          updatedAt: new Date(new Date(original.updatedAt).getTime() + 1),
        }] } }),
      });
      assert.equal(synced.status, 200);
      assert.ok((await synced.json()).results.some((result) => result.id === legacyId && result.status === "updated"));
      const updated = await request("GET", attendance + "/class/class-a?dateString=" + day, 200, { token: teacher });
      assert.equal(updated.records.length, 1);
      assert.equal(updated.records[0]._id, original._id);
      assert.equal(updated.records[0].status, "late");
    });

    await t.test("Marksheet write, edit, download, student results and analytics", async () => {
      const studentScore = { studentId: "student-a", studentName: "Student A", rollNo: "1", marks: { science: 16 } };
      const assessment = { classId: "class-a", examName: "Integration Science", examType: "class_test", singleSubjectKey: "science" };
      await request("POST", marks, 404, { token: foreignAdmin, body: assessment });
      await request("POST", marks, 400, { token: teacher, body: { ...assessment, studentScores: [null] } });
      await request("POST", marks, 400, {
        token: teacher, body: { ...assessment, studentScores: [{ ...studentScore, studentId: "student-b" }] },
      });
      const created = await request("POST", marks, 201, { token: teacher, body: { ...assessment, studentScores: [studentScore] } });
      examId = created.data.examId;
      assert.equal(created.data.studentScores[0].percentage, 80);
      const sheet = marks + "/" + examId;
      await request("GET", sheet, 404, { token: foreignAdmin });
      await request("PUT", sheet, 404, { token: peerTeacher, body: { studentScores: [studentScore] } });
      await request("GET", sheet + "/export-excel", 401);
      await request("PUT", sheet, 400, { token: teacher, body: { studentScores: [{ ...studentScore, marks: { science: 25 } }] } });
      await request("PUT", sheet, 200, {
        token: admin, body: { version: created.data.__v, studentScores: [{ ...studentScore, marks: { science: 18 } }] },
      });
      await request("PUT", sheet, 409, { token: teacher, body: { version: created.data.__v, studentScores: [studentScore] } });
      await request("POST", sheet + "/students", 201, { token: teacher, body: { studentName: "Manual row", rollNo: "2" } });
      await request("DELETE", sheet + "/students/2", 200, { token: teacher });
      const xlsx = await request("GET", sheet + "/export-excel", 200, { token: teacher, binary: true });
      assert.ok(require("xlsx").read(xlsx).SheetNames.length > 0);
      const results = await request("GET", marks + "/student/student-a", 200, { token: student });
      assert.equal(results.data.find((exam) => exam.examId === examId).score.percentage, 90);
      const report = await request("GET", analytics + "?examId=" + examId, 200, { token: admin });
      assert.equal(report.activeExam.examId, examId);
      assert.equal(report.studentProfiles[0].currentPerformance.percentage, 90);
      assert.equal(report.studentProfiles[0].attendance.attendanceRate, 100);
      await request("DELETE", sheet, 200, { token: teacher });
      await request("GET", sheet, 404, { token: teacher });
    });

    await t.test("Class XII workbook import and reimport", { skip: !workbook }, async () => {
      const credentials = path.join(temp, "import-credentials.json");
      // The importer parses CLI arguments, so preserve workbook paths that contain spaces.
      const args = ["backend/scripts/import_xii_unit_test_results.js", path.resolve(root, workbook), "SCHOOL-A", "class-xii"];
      const options = { cwd: root, env: { ...env, IMPORT_CREDENTIALS_FILE: credentials } };
      await run(process.execPath, args, options);
      const imported = await request("GET", marks + "?classId=class-xii", 200, { token: teacher });
      assert.equal(imported.count, 3);
      assert.ok(imported.data.every((exam) => exam.studentScores.length > 0 && exam.status === "draft"));
      const accounts = JSON.parse(await fs.readFile(credentials, "utf8"));
      assert.equal(new Set(accounts.map((account) => account.temporaryPassword)).size, accounts.length);
      if (process.platform !== "win32") assert.equal((await fs.stat(credentials)).mode & 0o777, 0o600);
      const { studentId, temporaryPassword } = accounts[0];
      const importedLogin = await request("POST", "/students/login", 200, { body: { studentId, password: temporaryPassword } });
      assert.equal(importedLogin.student.must_change_password, true);
      const resultsRoute = marks + "/student/" + encodeURIComponent(studentId);
      assert.equal((await request("GET", resultsRoute, 200, { token: importedLogin.token })).count, 0);
      await request("POST", "/api/auth/change-password", 200, {
        token: importedLogin.token, body: { newPassword: password },
      });
      await run(process.execPath, [...args, "--publish-reviewed"], options);
      const importedToken = await login("/students/login", { studentId });
      const found = await request("GET", resultsRoute, 200, { token: importedToken });
      assert.equal(found.count, 3);
      await request("GET", "/api/academic-analytics/class/class-xii", 200, { token: admin });
    });
  } catch (error) {
    if (backendLog) t.diagnostic(backendLog);
    throw error;
  } finally {
    await stop(backend);
    await mongoose.disconnect();
    await stop(mongo);
    await fs.rm(temp, { recursive: true, force: true });
  }
});
