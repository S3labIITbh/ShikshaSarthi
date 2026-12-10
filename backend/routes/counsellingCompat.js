// Counselling-Tutor API, mounted at /api/counselling/ct.
//
// Serves the original Counselling-Tutor pages (src/counselling/pages) with the exact
// request/response shapes of the standalone app's Next.js API routes, backed by
// ShikshaSarthi data:
//   - identity comes from the ShikshaSarthi login token (teacher / schooladmin / student)
//   - a teacher's "students" are the students enrolled in that teacher's classes
//   - "access code" is the student's ShikshaSarthi login ID
//   - counselling records live in CounsellingQuestionnaire/Assessment/Feedback
const express = require("express");
const { stableRecordId } = require("../utils/recordIdentity");
const router = express.Router();
const Student = require("../models/Student");
const Teacher = require("../models/Teacher");
const SchoolAdmin = require("../models/SchoolAdmin");
const School = require("../models/School");
const ClassModel = require("../models/Class");
const CounsellingQuestionnaire = require("../models/CounsellingQuestionnaire");
const CounsellingAssessment = require("../models/CounsellingAssessment");
const CounsellingFeedback = require("../models/CounsellingFeedback");
const { readAuthToken } = require("../middleware/auth");
const { counsellingRecordScope } = require("../utils/counsellingRecordScope");
const KEY = require("../data/counsellingKey.json");
const { computeCounsellingAnalytics } = require("../data/counsellingAnalytics.cjs");

const COUNSELLING_CLASSES = ["8", "9", "10", "11", "12"];
const TOTAL_QUESTIONS = KEY.assessment.length;

function responseMap(rows, valueKey) {
  if (!Array.isArray(rows) || !rows.length) return null;
  const entries = new Map(rows.map((row) => [row?.questionId, row?.[valueKey]]));
  return entries.size === rows.length ? entries : null;
}

function validChoices(values, allowed, limit) {
  return Array.isArray(values) && values.length > 0 && values.length <= limit &&
    new Set(values).size === values.length && values.every((value) => allowed.includes(value));
}

function validQuestionnaire(responses) {
  const answers = responseMap(responses, "answer");
  const questions = Object.entries(KEY.questionnaire);
  return answers?.size === questions.length && questions.every(([id, options]) => {
    const answer = answers.get(id);
    const rule = KEY.questionnaireRules[id];
    if (rule.maxSelections) return validChoices(answer, Object.keys(options), rule.maxSelections);
    const choice = typeof answer === "string" ? answer : answer?.choice;
    return typeof choice === "string" && Object.hasOwn(options, choice) &&
      (!rule.needsDetail.includes(choice) ||
        (typeof answer?.detail === "string" && Boolean(answer.detail.trim())));
  });
}

function validFeedback(ratings, strongestAreas, interestedAreas, workingStyle, comment) {
  const entries = responseMap(ratings, "rating");
  const required = Object.keys(KEY.teacherRatings);
  const { tf8, tf9, tf10 } = KEY.feedbackChoices;
  return entries?.size === required.length && required.every((id) => {
    const rating = entries.get(id);
    return Number.isInteger(rating) && rating >= 1 && rating <= 5;
  }) &&
    validChoices(strongestAreas, tf8.options, tf8.maxSelections) &&
    validChoices(interestedAreas, tf9.options, tf9.maxSelections) &&
    tf10.options.includes(workingStyle) &&
    (comment == null || typeof comment === "string");
}

async function saveCounsellingRecord(model, student, payload, allowEdits = false) {
  const { studentId, schoolId } = student;
  const existing = await model.findOne({ ...counsellingRecordScope(schoolId), studentId }).select("_id status").lean();
  if (existing?.status === "completed" && !allowEdits) return null;
  const id = existing?._id || stableRecordId(model.modelName, schoolId, studentId);
  const filter = allowEdits
    ? { _id: id }
    : { _id: id, $or: [{ isDeleted: true }, { status: { $ne: "completed" } }] };
  try {
    return await model.findOneAndUpdate(
      filter,
      { ...payload, studentId, schoolId, isDeleted: false, status: "completed", completedAt: new Date() },
      { upsert: true, new: true, includeDeleted: true, setDefaultsOnInsert: true }
    ).lean();
  } catch (error) {
    if (error.code === 11000 && !allowEdits) return null;
    throw error;
  }
}

const classNumber = (s) => (String(s.class || "").match(/\d+/) || [""])[0];
const recordStatus = (rec) => (!rec ? "not_started" : rec.status === "completed" ? "completed" : "in_progress");

async function schoolNameOf(schoolId) {
  if (!schoolId) return "";
  const school = await School.findOne({ schoolId }).select("schoolName name").lean();
  return school?.schoolName || school?.name || "";
}

// ---------- auth helpers ----------
function staffOnly(req, res, next) {
  const auth = readAuthToken(req);
  if (!auth?.schoolId || !auth.identifier || !["teacher", "schooladmin"].includes(auth.role)) {
    return res.status(401).json({ error: "Not authenticated" });
  }
  req.ct = auth;
  next();
}

function teacherOnly(req, res, next) {
  const auth = readAuthToken(req);
  if (!auth?.schoolId || !auth.identifier || auth.role !== "teacher") {
    return res.status(401).json({ error: "Not authenticated" });
  }
  req.ct = auth;
  next();
}

/** Students the signed-in staff member may see (teacher: own classes; admin: school, classes 8-12). */
async function visibleStudents(auth, classFilter) {
  let students;
  if (auth.role === "teacher") {
    const classes = await ClassModel.find({ teacherId: auth.identifier, schoolId: auth.schoolId }).select("students").lean();
    const ids = [...new Set(classes.flatMap((c) => c.students || []))];
    students = await Student.find({ studentId: { $in: ids }, schoolId: auth.schoolId }).lean();
  } else {
    students = (await Student.find({ schoolId: auth.schoolId }).lean()).filter((s) =>
      COUNSELLING_CLASSES.includes(classNumber(s))
    );
  }
  if (classFilter) students = students.filter((s) => classNumber(s) === String(classFilter) || s.class === classFilter);
  return students;
}

// Records saved by the interim ShikshaSarthi pages used other shapes; convert them to
// the original Counselling-Tutor shapes so every record counts in the original engine.
function toOriginalQuestionnaire(responses) {
  if (Array.isArray(responses) || !responses || typeof responses !== "object") return responses;
  const answers = responses.answers || {};
  const proofs = responses.proofs || {};
  const followUps = responses.followUps || {};
  return Object.entries(answers).map(([questionId, answer]) => {
    const detail = questionId === "q7" ? followUps.q7 : proofs[questionId];
    return detail ? { questionId, answer: { choice: answer, detail } } : { questionId, answer };
  });
}

function toOriginalRatings(ratings) {
  if (Array.isArray(ratings) || !ratings || typeof ratings !== "object") return ratings;
  return Object.entries(ratings).map(([questionId, rating]) => ({ questionId, rating }));
}

async function loadRecords(studentIds, schoolId) {
  const filter = { ...counsellingRecordScope(schoolId), studentId: { $in: studentIds } };
  const [qs, as, fs] = await Promise.all([
    CounsellingQuestionnaire.find(filter).sort({ updatedAt: 1, _id: 1 }).lean(),
    CounsellingAssessment.find(filter).sort({ updatedAt: 1, _id: 1 }).lean(),
    CounsellingFeedback.find(filter).sort({ updatedAt: 1, _id: 1 }).lean(),
  ]);
  return {
    q: new Map(qs.map((r) => [r.studentId, { ...r, responses: toOriginalQuestionnaire(r.responses) }])),
    a: new Map(as.map((r) => [r.studentId, r])),
    f: new Map(fs.map((r) => [r.studentId, { ...r, ratings: toOriginalRatings(r.ratings) }])),
  };
}

/** A ShikshaSarthi student in the original Counselling-Tutor Student shape. */
function toCtStudent(s, recs, schoolName, full) {
  const profile = s.metadata?.counselling || {};
  const q = recs.q.get(s.studentId);
  const a = recs.a.get(s.studentId);
  const f = recs.f.get(s.studentId);
  const base = {
    id: s.studentId,
    name: s.name,
    dob: profile.dob || null,
    classGrade: classNumber(s) || s.class || "",
    school: schoolName || null,
    parentJob: profile.parentJob || null,
    familyIncome: profile.familyIncome || null,
    parentBackground: profile.parentBackground || null,
    backgroundInfo: profile.backgroundInfo || null,
    accessCode: s.username || s.studentId,
    questionnaireStatus: recordStatus(q),
    assessmentStatus: recordStatus(a),
    feedbackStatus: recordStatus(f),
    createdAt: s.createdAt,
    updatedAt: s.updatedAt,
  };
  if (!full) {
    return {
      ...base,
      questionnaireResponse: q ? { id: String(q._id), completedAt: q.completedAt } : null,
      assessmentResponse: a
        ? { id: String(a._id), score: a.score, totalQuestions: a.totalQuestions, completedAt: a.completedAt }
        : null,
      teacherFeedback: f ? { id: String(f._id), completedAt: f.completedAt } : null,
    };
  }
  return {
    ...base,
    questionnaireResponse: q ? { id: String(q._id), studentId: s.studentId, responses: q.responses, completedAt: q.completedAt } : null,
    assessmentResponse: a
      ? { id: String(a._id), studentId: s.studentId, responses: a.responses, score: a.score, totalQuestions: a.totalQuestions, completedAt: a.completedAt }
      : null,
    teacherFeedback: f
      ? {
          id: String(f._id),
          studentId: s.studentId,
          teacherId: f.teacherId,
          ratings: f.ratings,
          strongestAreas: f.strongestAreas || [],
          interestedAreas: f.interestedAreas || [],
          workingStyle: f.workingStyle || null,
          comment: f.comment || null,
          completedAt: f.completedAt,
        }
      : null,
  };
}

async function findVisibleStudent(auth, id) {
  const students = await visibleStudents(auth);
  return students.find((s) => s.studentId === id) || null;
}

// ---------- teacher / admin ----------

// GET /me  (original: /api/auth/me)
router.get("/me", staffOnly, async (req, res) => {
  try {
    const auth = req.ct;
    const school = await schoolNameOf(auth.schoolId);
    if (auth.role === "teacher") {
      const t = await Teacher.findOne({ teacherId: auth.identifier }).select("teacherId name email schoolId").lean();
      if (!t) return res.status(401).json({ error: "Not authenticated" });
      return res.json({ teacher: { teacherId: t.teacherId, name: t.name, email: t.email || "", school, role: "teacher" } });
    }
    const admin = await SchoolAdmin.findOne({ username: auth.identifier }).select("name email").lean();
    return res.json({ teacher: { teacherId: auth.identifier, name: admin?.name || auth.identifier, email: admin?.email || "", school, role: "schooladmin" } });
  } catch (error) {
    console.error("ct /me:", error);
    res.status(500).json({ error: "Failed to load session" });
  }
});

// GET /students?search=&class=  (original: GET /api/students)
router.get("/students", staffOnly, async (req, res) => {
  try {
    let students = await visibleStudents(req.ct, req.query.class);
    const search = String(req.query.search || "").trim().toLowerCase();
    if (search) students = students.filter((s) => String(s.name || "").toLowerCase().includes(search));
    students.sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
    const recs = await loadRecords(students.map((s) => s.studentId), req.ct.schoolId);
    const school = await schoolNameOf(req.ct.schoolId);
    res.json({ students: students.map((s) => toCtStudent(s, recs, school, false)) });
  } catch (error) {
    console.error("ct /students:", error);
    res.status(500).json({ error: "Failed to load students" });
  }
});

// POST /students/:id/profile  (replaces original POST /api/students: students already exist
// in ShikshaSarthi, so the intake form saves the counselling profile onto that student)
router.post("/students/:id/profile", teacherOnly, async (req, res) => {
  try {
    const student = await findVisibleStudent(req.ct, req.params.id);
    if (!student) return res.status(404).json({ error: "Student not found" });
    const { dob, parentJob, familyIncome, parentBackground, backgroundInfo } = req.body || {};
    if (!dob) return res.status(400).json({ error: "Date of birth is required" });
    if (Number.isNaN(new Date(dob).getTime())) return res.status(400).json({ error: "Invalid date of birth" });
    const doc = await Student.findOne({ studentId: student.studentId });
    doc.metadata = {
      ...(doc.metadata || {}),
      counselling: {
        dob: new Date(dob).toISOString(),
        parentJob: parentJob || null,
        familyIncome: familyIncome || null,
        parentBackground: parentBackground || null,
        backgroundInfo: backgroundInfo || null,
      },
    };
    doc.markModified("metadata");
    await doc.save();
    const recs = await loadRecords([doc.studentId], student.schoolId);
    res.status(201).json({ student: toCtStudent(doc.toObject(), recs, await schoolNameOf(doc.schoolId), false) });
  } catch (error) {
    console.error("ct profile:", error);
    res.status(500).json({ error: "Failed to save student profile" });
  }
});

// GET /students/:id  (original: GET /api/students/[id])
router.get("/students/:id", staffOnly, async (req, res) => {
  try {
    const student = await findVisibleStudent(req.ct, req.params.id);
    if (!student) return res.status(404).json({ error: "Student not found" });
    const recs = await loadRecords([student.studentId], student.schoolId);
    res.json({ student: toCtStudent(student, recs, await schoolNameOf(student.schoolId), true) });
  } catch (error) {
    console.error("ct student:", error);
    res.status(500).json({ error: "Failed to load student" });
  }
});

// DELETE /students/:id  (original deleted the student; here the ShikshaSarthi account is kept
// and only the student's counselling records are removed, soft-deleted so it syncs)
router.delete("/students/:id", teacherOnly, async (req, res) => {
  try {
    const student = await findVisibleStudent(req.ct, req.params.id);
    if (!student) return res.status(404).json({ error: "Student not found or unauthorized" });
    const set = { $set: { isDeleted: true, synced: false, updatedAt: new Date() } };
    const filter = { ...counsellingRecordScope(student.schoolId), studentId: student.studentId };
    await Promise.all([
      CounsellingQuestionnaire.updateMany(filter, set),
      CounsellingAssessment.updateMany(filter, set),
      CounsellingFeedback.updateMany(filter, set),
    ]);
    res.json({ success: true, message: "Counselling records reset", deletedId: student.studentId });
  } catch (error) {
    console.error("ct delete:", error);
    res.status(500).json({ error: "Failed to reset counselling records" });
  }
});

// POST /students/:id/feedback  (original: POST /api/students/[id]/feedback)
router.post("/students/:id/feedback", teacherOnly, async (req, res) => {
  try {
    const student = await findVisibleStudent(req.ct, req.params.id);
    if (!student) return res.status(404).json({ error: "Student not found" });
    const { ratings, strongestAreas, interestedAreas, workingStyle, comment } = req.body || {};
    if (!validFeedback(ratings, strongestAreas, interestedAreas, workingStyle, comment)) {
      return res.status(400).json({ error: "Complete all required feedback fields with valid ratings and choices" });
    }
    const feedback = await saveCounsellingRecord(CounsellingFeedback, student, {
      teacherId: req.ct.identifier, ratings, strongestAreas, interestedAreas, workingStyle, comment: comment || null,
    }, true);
    res.status(201).json({ feedback: { ...feedback, id: String(feedback._id) }, success: true });
  } catch (error) {
    console.error("ct feedback:", error);
    res.status(500).json({ error: "Failed to submit feedback" });
  }
});

// GET /analytics?class=  (original: GET /api/analytics, same engine)
router.get("/analytics", staffOnly, async (req, res) => {
  try {
    const students = (await visibleStudents(req.ct, req.query.class)).sort((a, b) =>
      String(a.name).localeCompare(String(b.name))
    );
    const recs = await loadRecords(students.map((s) => s.studentId), req.ct.schoolId);
    const school = await schoolNameOf(req.ct.schoolId);
    const ctStudents = students.map((s) => toCtStudent(s, recs, school, true));
    res.json(computeCounsellingAnalytics(ctStudents));
  } catch (error) {
    console.error("ct analytics:", error);
    res.status(500).json({ error: "Failed to generate analytics" });
  }
});

// ---------- student ----------
function studentSelf(req, res, next) {
  const auth = readAuthToken(req);
  if (!auth?.schoolId || !auth.identifier || auth.role !== "student") return res.status(401).json({ error: "Not authenticated" });
  if (req.params.id && req.params.id !== auth.identifier) return res.status(403).json({ error: "Forbidden" });
  req.ct = auth;
  next();
}

async function studentStatus(studentId, schoolId) {
  const s = await Student.findOne({ studentId, schoolId }).lean();
  if (!s) return null;
  const recs = await loadRecords([studentId], schoolId);
  const ct = toCtStudent(s, recs, "", false);
  return {
    id: ct.id,
    name: ct.name,
    classGrade: ct.classGrade,
    accessCode: ct.accessCode,
    questionnaireStatus: ct.questionnaireStatus,
    assessmentStatus: ct.assessmentStatus,
    feedbackStatus: ct.feedbackStatus,
  };
}

// GET /student/me  (original: POST /api/student/access returned this record)
router.get("/student/me", studentSelf, async (req, res) => {
  const student = await studentStatus(req.ct.identifier, req.ct.schoolId);
  if (!student) return res.status(404).json({ error: "Student not found" });
  res.json({ student });
});

// GET /student/:id/status
router.get("/student/:id/status", studentSelf, async (req, res) => {
  try {
    const student = await studentStatus(req.params.id, req.ct.schoolId);
    if (!student) return res.status(404).json({ error: "Student not found" });
    res.json({ student });
  } catch {
    res.status(500).json({ error: "Failed to fetch student status" });
  }
});

// POST /student/:id/questionnaire  (original shape: { responses: [{ questionId, answer }] })
router.post("/student/:id/questionnaire", studentSelf, async (req, res) => {
  try {
    const student = await Student.findOne({ studentId: req.params.id, schoolId: req.ct.schoolId }).lean();
    if (!student) return res.status(404).json({ error: "Student not found" });
    const { responses } = req.body || {};
    if (!validQuestionnaire(responses)) {
      return res.status(400).json({ error: "Answer every questionnaire item and provide required details" });
    }
    const saved = await saveCounsellingRecord(CounsellingQuestionnaire, student, { responses });
    if (!saved) return res.status(409).json({ error: "Questionnaire already completed" });
    res.status(201).json({ success: true });
  } catch (error) {
    console.error("ct questionnaire:", error);
    res.status(500).json({ error: "Failed to submit questionnaire" });
  }
});

// POST /student/:id/assessment  (original: graded on the server, never trusting the client)
router.post("/student/:id/assessment", studentSelf, async (req, res) => {
  try {
    const student = await Student.findOne({ studentId: req.params.id, schoolId: req.ct.schoolId }).lean();
    if (!student) return res.status(404).json({ error: "Student not found" });
    const { answers } = req.body || {};
    const answersMap = responseMap(answers, "selectedAnswer");
    if (!answersMap || [...answersMap].some(([id, choice]) =>
      !KEY.assessment.find((question) => question.id === id)?.options.includes(choice)
    )) {
      return res.status(400).json({ error: "Provide at least one valid assessment answer" });
    }
    const graded = KEY.assessment.map((q) => {
      const selected = answersMap.get(q.id) || "";
      return { questionId: q.id, selectedAnswer: selected, isCorrect: Boolean(selected && (q.correctAnswer === selected || q.correctAnswerHi === selected)) };
    });
    const score = graded.filter((r) => r.isCorrect).length;
    const saved = await saveCounsellingRecord(CounsellingAssessment, student, { responses: graded, score, totalQuestions: TOTAL_QUESTIONS });
    if (!saved) return res.status(409).json({ error: "Assessment already completed" });
    res.status(201).json({ success: true, score, total: TOTAL_QUESTIONS });
  } catch (error) {
    console.error("ct assessment:", error);
    res.status(500).json({ error: "Failed to submit assessment" });
  }
});

// GET /student/:id/assessment
router.get("/student/:id/assessment", studentSelf, async (req, res) => {
  try {
    const a = await CounsellingAssessment.findOne({ ...counsellingRecordScope(req.ct.schoolId), studentId: req.params.id }).sort({ updatedAt: -1 }).lean();
    if (!a || a.status !== "completed") {
      return res.json({ error: "Assessment not completed yet", assessmentResponse: null });
    }
    res.json({
      assessmentResponse: { id: String(a._id), studentId: a.studentId, responses: a.responses, score: a.score, totalQuestions: a.totalQuestions, completedAt: a.completedAt },
    });
  } catch {
    res.status(500).json({ error: "Failed to fetch assessment response" });
  }
});

module.exports = router;
