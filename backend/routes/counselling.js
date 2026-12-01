const express = require("express");
const mongoose = require("mongoose");
const router = express.Router();
const Student = require("../models/Student");
const Teacher = require("../models/Teacher");
const ClassModel = require("../models/Class");
const CounsellingQuestionnaire = require("../models/CounsellingQuestionnaire");
const CounsellingAssessment = require("../models/CounsellingAssessment");
const CounsellingFeedback = require("../models/CounsellingFeedback");
const {
  getAcademicProof,
  getStandardizedDreamCareer,
  deduceRecommendedStream,
} = require("../utils/academic-insights");
// Generated from src/data/counselling/*.ts by scripts/build_counselling_key.mjs
const COUNSELLING_KEY = require("../data/counsellingKey.json");

const ASSESSMENT_KEY = COUNSELLING_KEY.assessment;
const TOTAL_ASSESSMENT_QUESTIONS = ASSESSMENT_KEY.length;
// Counselling targets classes 8-12 (as in the original Counselling-Tutor).
const COUNSELLING_CLASSES = ["8", "9", "10", "11", "12"];

const studentQuery = (id) => ({ studentId: String(id).trim() });

function findTeacher(identifier) {
  const id = String(identifier || "").trim();
  if (!id) return null;
  const or = [{ teacherId: id }, { username: id }];
  if (mongoose.isValidObjectId(id)) or.push({ _id: id });
  return Teacher.findOne({ $or: or });
}

function classNumber(student) {
  const match = String(student.class || "").match(/\d+/);
  return match ? match[0] : "";
}

function optionLabel(questionId, value) {
  const opt = COUNSELLING_KEY.questionnaire[questionId]?.[value];
  if (opt) return opt.label;
  return String(value).replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

/**
 * Normalises a stored questionnaire into { answers, proofs, followUps } keyed by
 * question id (q1..q10). Accepts the shape QuestionnairePage.tsx submits
 * ({ answers, proofs, followUps }) and the original Counselling-Tutor shape
 * ([{ questionId, answer }] where q4/q7 answers may be { choice, detail }).
 */
function normaliseQuestionnaire(responses) {
  const out = { answers: {}, proofs: {}, followUps: {} };
  if (!responses) return out;

  if (Array.isArray(responses)) {
    for (const item of responses) {
      if (!item || typeof item.questionId !== "string") continue;
      const ans = item.answer;
      if (ans && typeof ans === "object" && !Array.isArray(ans) && "choice" in ans) {
        out.answers[item.questionId] = ans.choice;
        if (typeof ans.detail === "string" && ans.detail.trim()) {
          if (item.questionId === "q7") out.followUps.q7 = ans.detail;
          else out.proofs[item.questionId] = ans.detail;
        }
      } else {
        out.answers[item.questionId] = ans;
      }
    }
    return out;
  }

  if (typeof responses === "object") {
    out.answers = responses.answers && typeof responses.answers === "object" ? responses.answers : {};
    out.proofs = responses.proofs && typeof responses.proofs === "object" ? responses.proofs : {};
    out.followUps = responses.followUps && typeof responses.followUps === "object" ? responses.followUps : {};
  }
  return out;
}

/** Ratings arrive as { competencyId: n } from TeacherEvaluationPage.tsx, or as [{ questionId, rating }]. */
function normaliseRatings(ratings) {
  if (Array.isArray(ratings)) {
    return ratings
      .map((r) => [r && (r.questionId || r.competencyId), r && r.rating])
      .filter(([k, v]) => k && typeof v === "number");
  }
  if (ratings && typeof ratings === "object") {
    return Object.entries(ratings).filter(([, v]) => typeof v === "number");
  }
  return [];
}

function gradeAssessment(answers) {
  const answerMap = new Map(
    (Array.isArray(answers) ? answers : [])
      .filter((a) => a && typeof a.questionId === "string")
      .map((a) => [a.questionId, String(a.selectedAnswer ?? "")])
  );
  const graded = ASSESSMENT_KEY.map((q) => {
    const selected = answerMap.get(q.id) || "";
    return {
      questionId: q.id,
      selectedAnswer: selected,
      isCorrect: Boolean(selected && (selected === q.correctAnswer || selected === q.correctAnswerHi)),
    };
  });
  return { graded, score: graded.filter((r) => r.isCorrect).length };
}

// 1. Get student counselling status and existing responses
router.get("/student/:studentId", async (req, res) => {
  try {
    const { studentId } = req.params;
    const student = await Student.findOne(studentQuery(studentId));
    if (!student) {
      return res.status(404).json({ error: "Student not found" });
    }

    const [questionnaire, assessment, feedback] = await Promise.all([
      CounsellingQuestionnaire.findOne({ studentId: student.studentId }).lean(),
      CounsellingAssessment.findOne({ studentId: student.studentId }).lean(),
      CounsellingFeedback.findOne({ studentId: student.studentId }).lean(),
    ]);

    res.json({
      student: {
        studentId: student.studentId,
        name: student.name,
        class: student.class || student.batch,
        schoolId: student.schoolId,
      },
      status: {
        questionnaire: questionnaire ? questionnaire.status : "not_started",
        assessment: assessment ? assessment.status : "not_started",
        feedback: feedback ? feedback.status : "not_started",
      },
      questionnaire: questionnaire || null,
      assessment: assessment || null,
      feedback: feedback || null,
    });
  } catch (error) {
    console.error("Error fetching student counselling data:", error);
    res.status(500).json({ error: "Failed to fetch student counselling data" });
  }
});

// 2. Submit Part 1: Self-Discovery Questionnaire
router.post("/student/:studentId/questionnaire", async (req, res) => {
  try {
    const { studentId } = req.params;
    const { responses } = req.body || {};
    const status = req.body?.status === "in_progress" ? "in_progress" : "completed";

    if (!responses || typeof responses !== "object") {
      return res.status(400).json({ error: "Responses are required" });
    }

    const student = await Student.findOne(studentQuery(studentId));
    if (!student) {
      return res.status(404).json({ error: "Student not found" });
    }

    const existing = await CounsellingQuestionnaire.findOne({ studentId: student.studentId }).lean();
    if (existing && existing.status === "completed") {
      return res.status(409).json({ error: "Questionnaire already completed" });
    }

    const updated = await CounsellingQuestionnaire.findOneAndUpdate(
      { studentId: student.studentId },
      {
        studentId: student.studentId,
        schoolId: student.schoolId,
        responses,
        status,
        completedAt: new Date(),
      },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );

    res.json({ message: "Questionnaire saved successfully", questionnaire: updated });
  } catch (error) {
    console.error("Error saving questionnaire:", error);
    res.status(500).json({ error: "Failed to save questionnaire" });
  }
});

// 3. Submit Part 2: Brain & Life Assessment (graded on the server; client scores are ignored)
router.post("/student/:studentId/assessment", async (req, res) => {
  try {
    const { studentId } = req.params;
    const answers = req.body?.answers || req.body?.responses;

    if (!Array.isArray(answers)) {
      return res.status(400).json({ error: "Answers are required" });
    }

    const student = await Student.findOne(studentQuery(studentId));
    if (!student) {
      return res.status(404).json({ error: "Student not found" });
    }

    const existing = await CounsellingAssessment.findOne({ studentId: student.studentId }).lean();
    if (existing && existing.status === "completed") {
      return res.status(409).json({ error: "Assessment already completed" });
    }

    const { graded, score } = gradeAssessment(answers);

    const updated = await CounsellingAssessment.findOneAndUpdate(
      { studentId: student.studentId },
      {
        studentId: student.studentId,
        schoolId: student.schoolId,
        responses: graded,
        score,
        totalQuestions: TOTAL_ASSESSMENT_QUESTIONS,
        status: "completed",
        completedAt: new Date(),
      },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );

    res.json({
      message: "Assessment saved successfully",
      score,
      total: TOTAL_ASSESSMENT_QUESTIONS,
      assessment: updated,
    });
  } catch (error) {
    console.error("Error saving assessment:", error);
    res.status(500).json({ error: "Failed to save assessment" });
  }
});

// 4. Get teacher's students with their counselling progress
router.get("/teacher/:teacherId/students", async (req, res) => {
  try {
    const teacher = await findTeacher(req.params.teacherId);
    if (!teacher) {
      return res.status(404).json({ error: "Teacher not found" });
    }

    const classes = await ClassModel.find({ teacherId: teacher.teacherId }).lean();
    const studentIds = [...new Set(classes.flatMap((c) => (Array.isArray(c.students) ? c.students : [])))];

    // Students in the teacher's classes; if the teacher has no classes yet, the
    // counselling-age students (classes 8-12) of the teacher's own school.
    let students = [];
    const fields = "studentId name class batch schoolId profilePhoto";
    if (studentIds.length > 0) {
      students = await Student.find({ studentId: { $in: studentIds } }).select(fields).lean();
    } else if (teacher.schoolId) {
      students = (await Student.find({ schoolId: teacher.schoolId }).select(fields).lean()).filter((s) =>
        COUNSELLING_CLASSES.includes(classNumber(s))
      );
    }

    const allStudentIds = students.map((s) => s.studentId);
    const [questionnaires, assessments, feedbacks] = await Promise.all([
      CounsellingQuestionnaire.find({ studentId: { $in: allStudentIds } }).lean(),
      CounsellingAssessment.find({ studentId: { $in: allStudentIds } }).lean(),
      CounsellingFeedback.find({ studentId: { $in: allStudentIds } }).lean(),
    ]);

    const qMap = new Map(questionnaires.map((q) => [q.studentId, q]));
    const aMap = new Map(assessments.map((a) => [a.studentId, a]));
    const fMap = new Map(feedbacks.map((f) => [f.studentId, f]));

    const roster = students.map((s) => ({
      studentId: s.studentId,
      name: s.name,
      class: s.class || s.batch || "-",
      schoolId: s.schoolId,
      profilePhoto: s.profilePhoto,
      questionnaireStatus: qMap.get(s.studentId)?.status || "not_started",
      assessmentStatus: aMap.get(s.studentId)?.status || "not_started",
      assessmentScore: aMap.has(s.studentId) ? aMap.get(s.studentId).score : null,
      feedbackStatus: fMap.get(s.studentId)?.status || "not_started",
      evaluatedAt: fMap.get(s.studentId)?.completedAt || null,
    }));

    res.json({
      teacher: { teacherId: teacher.teacherId, name: teacher.name, schoolId: teacher.schoolId },
      students: roster,
    });
  } catch (error) {
    console.error("Error fetching teacher counselling roster:", error);
    res.status(500).json({ error: "Failed to fetch teacher roster" });
  }
});

// 5. Submit Part 3: Teacher Evaluation
router.post("/teacher/:teacherId/evaluate/:studentId", async (req, res) => {
  try {
    const { studentId } = req.params;
    const { ratings, strongestAreas, interestedAreas, workingStyle, comment } = req.body || {};

    if (normaliseRatings(ratings).length === 0) {
      return res.status(400).json({ error: "Ratings are required" });
    }

    const [teacher, student] = await Promise.all([
      findTeacher(req.params.teacherId),
      Student.findOne(studentQuery(studentId)),
    ]);
    if (!teacher) {
      return res.status(404).json({ error: "Teacher not found" });
    }
    if (!student) {
      return res.status(404).json({ error: "Student not found" });
    }
    if (teacher.schoolId && student.schoolId && String(teacher.schoolId) !== String(student.schoolId)) {
      return res.status(403).json({ error: "Teacher and student belong to different schools" });
    }

    const updated = await CounsellingFeedback.findOneAndUpdate(
      { studentId: student.studentId },
      {
        studentId: student.studentId,
        teacherId: teacher.teacherId,
        schoolId: student.schoolId,
        ratings,
        strongestAreas: Array.isArray(strongestAreas) ? strongestAreas : [],
        interestedAreas: Array.isArray(interestedAreas) ? interestedAreas : [],
        workingStyle: workingStyle || "",
        comment: comment || "",
        status: "completed",
        completedAt: new Date(),
      },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );

    res.json({ message: "Teacher evaluation saved successfully", feedback: updated });
  } catch (error) {
    console.error("Error saving teacher evaluation:", error);
    res.status(500).json({ error: "Failed to save teacher evaluation" });
  }
});

// 6. Comprehensive Student Counselling Dossier
router.get("/student/:studentId/report", async (req, res) => {
  try {
    const student = await Student.findOne(studentQuery(req.params.studentId)).lean();
    if (!student) {
      return res.status(404).json({ error: "Student not found" });
    }

    const [questionnaire, assessment, feedback] = await Promise.all([
      CounsellingQuestionnaire.findOne({ studentId: student.studentId }).lean(),
      CounsellingAssessment.findOne({ studentId: student.studentId }).lean(),
      CounsellingFeedback.findOne({ studentId: student.studentId }).lean(),
    ]);

    let teacher = null;
    if (feedback && feedback.teacherId) {
      teacher = await Teacher.findOne({ teacherId: feedback.teacherId }).select("name email schoolId").lean();
    }

    res.json({
      student: {
        studentId: student.studentId,
        name: student.name,
        class: student.class || student.batch,
        schoolId: student.schoolId,
        phone: student.phone,
      },
      questionnaire: questionnaire || null,
      assessment: assessment || null,
      feedback: feedback || null,
      counselor: teacher || null,
    });
  } catch (error) {
    console.error("Error generating student dossier:", error);
    res.status(500).json({ error: "Failed to generate report" });
  }
});

function toChart(counts, totalStudents, questionId, colorFor) {
  return Object.entries(counts)
    .sort((a, b) => b[1] - a[1])
    .map(([key, count], i) => ({
      id: key,
      label: questionId ? optionLabel(questionId, key) : key,
      count,
      percent: totalStudents > 0 ? Math.round((count / totalStudents) * 100) : 0,
      color: colorFor(i),
    }));
}

// 7. Cohort analytics for one school (optionally one class)
router.get("/analytics/:schoolId", async (req, res) => {
  try {
    const { schoolId } = req.params;
    if (!schoolId || schoolId === "all") {
      return res.status(400).json({ error: "A schoolId is required for counselling analytics" });
    }

    const [allStudents, questionnaires, assessments, feedbacks] = await Promise.all([
      Student.find({ schoolId }).select("studentId name class batch schoolId").lean(),
      CounsellingQuestionnaire.find({ schoolId }).lean(),
      CounsellingAssessment.find({ schoolId }).lean(),
      CounsellingFeedback.find({ schoolId }).lean(),
    ]);

    const qMap = new Map(questionnaires.map((q) => [q.studentId, q]));
    const aMap = new Map(assessments.map((a) => [a.studentId, a]));
    const fMap = new Map(feedbacks.map((f) => [f.studentId, f]));

    // Cohort: counselling-age students (classes 8-12) plus anyone who has counselling records.
    let students = allStudents.filter(
      (s) =>
        COUNSELLING_CLASSES.includes(classNumber(s)) ||
        qMap.has(s.studentId) ||
        aMap.has(s.studentId) ||
        fMap.has(s.studentId)
    );
    if (req.query.classId) {
      const cls = await ClassModel.findOne({ classId: req.query.classId, schoolId }).lean();
      const enrolled = new Set(cls?.students || []);
      students = students.filter((s) => enrolled.has(s.studentId));
    }

    const totalStudents = students.length;
    let qCompletedCount = 0;
    let aCompletedCount = 0;
    let fCompletedCount = 0;

    const q1Counts = {};
    const q2Counts = {};
    const q3Counts = {};
    const q4Counts = {};
    const q6Counts = {};
    const q10Counts = {};

    const scores = [];
    const scoreCounts = {};
    const innovations = [];
    const roster = [];
    const feedbackRatingSums = {};

    const countMulti = (counts, value, collect) => {
      for (const v of Array.isArray(value) ? value : value ? [value] : []) {
        counts[v] = (counts[v] || 0) + 1;
        if (collect) collect.push(v);
      }
    };

    students.forEach((student, idx) => {
      const qRes = qMap.get(student.studentId);
      const aRes = aMap.get(student.studentId);
      const fRes = fMap.get(student.studentId);

      const passionIds = [];
      const superpowerIds = [];
      let dreamRaw = "";
      let proofRaw = "";

      if (qRes && qRes.status === "completed") {
        qCompletedCount++;
        const { answers, proofs, followUps } = normaliseQuestionnaire(qRes.responses);

        countMulti(q1Counts, answers.q1, passionIds);
        countMulti(q2Counts, answers.q2);
        countMulti(q3Counts, answers.q3, superpowerIds);
        countMulti(q4Counts, answers.q4);
        countMulti(q6Counts, answers.q6);
        countMulti(q10Counts, answers.q10);

        dreamRaw = String(followUps.q7 || "").trim() || (answers.q6 ? optionLabel("q6", [].concat(answers.q6)[0]) : "");

        for (const text of Object.values(proofs)) {
          if (typeof text !== "string" || text.trim().length <= 3) continue;
          proofRaw = text;
          const annotation = getAcademicProof(text);
          if (annotation) {
            innovations.push({
              studentId: student.studentId,
              studentName: student.name,
              classGrade: student.class || student.batch || "",
              rawProof: text,
              title: annotation.title,
              category: annotation.category,
              academicDescription: annotation.academicDescription,
            });
          }
        }
      }

      let score = null;
      let totalQ = TOTAL_ASSESSMENT_QUESTIONS;
      let scorePct = null;
      if (aRes && aRes.status === "completed" && typeof aRes.score === "number") {
        aCompletedCount++;
        score = aRes.score;
        totalQ = aRes.totalQuestions || TOTAL_ASSESSMENT_QUESTIONS;
        scorePct = Math.round((score / totalQ) * 100);
        scores.push(score);
        scoreCounts[score] = (scoreCounts[score] || 0) + 1;
      }

      if (fRes) {
        if (fRes.status === "completed") fCompletedCount++;
        for (const [key, val] of normaliseRatings(fRes.ratings)) {
          if (!feedbackRatingSums[key]) feedbackRatingSums[key] = { sum: 0, count: 0 };
          feedbackRatingSums[key].sum += val;
          feedbackRatingSums[key].count++;
        }
      }

      // Only recommend a stream when the student has actually given us something to go on.
      const hasData = Boolean(qRes && qRes.status === "completed") || score !== null;
      const passions = passionIds.map((p) => optionLabel("q1", p));
      const superpowers = superpowerIds.map((p) => optionLabel("q3", p));
      const streamRec = hasData
        ? deduceRecommendedStream({
            score: score ?? 0,
            totalQuestions: totalQ,
            passions,
            superpowers,
            dreamCareer: dreamRaw,
            rawProof: proofRaw,
          })
        : null;

      roster.push({
        serial: idx + 1,
        id: student.studentId,
        studentId: student.studentId,
        name: student.name,
        class: student.class || student.batch || "",
        school: student.schoolId,
        topPassions: passions,
        dreamCareer: dreamRaw ? getStandardizedDreamCareer(dreamRaw) : "",
        score,
        totalQuestions: totalQ,
        scorePercent: scorePct,
        recommendedStream: streamRec ? streamRec.recommendedStream : "",
        recommendedPathway: streamRec ? streamRec.recommendedPathway : "",
        guidanceNote: streamRec ? streamRec.guidanceNote : "",
        questionnaireStatus: qRes ? qRes.status : "not_started",
        assessmentStatus: aRes ? aRes.status : "not_started",
        feedbackStatus: fRes ? fRes.status : "not_started",
      });
    });

    const avgScore = scores.length > 0 ? +(scores.reduce((a, b) => a + b, 0) / scores.length).toFixed(1) : 0;
    const maxScore = scores.length > 0 ? Math.max(...scores) : 0;
    const minScore = scores.length > 0 ? Math.min(...scores) : 0;
    const flawlessScoreCount = scores.filter((s) => s === TOTAL_ASSESSMENT_QUESTIONS).length;
    const highAptitudePercent = scores.length > 0 ? Math.round((flawlessScoreCount / scores.length) * 100) : 0;

    const passionColors = ["#312e81", "#4338ca", "#4f46e5", "#6366f1", "#0284c7", "#06b6d4", "#0d9488", "#10b981"];
    const donutColors = ["#2563eb", "#059669", "#d97706", "#7c3aed", "#dc2626"];

    const scoreDistributionList = Object.keys(scoreCounts)
      .map(Number)
      .sort((a, b) => b - a)
      .map((sc) => {
        const pct = Math.round((sc / TOTAL_ASSESSMENT_QUESTIONS) * 100);
        return {
          score: sc,
          count: scoreCounts[sc],
          percent: Math.round((scoreCounts[sc] / scores.length) * 100),
          tier: sc === TOTAL_ASSESSMENT_QUESTIONS ? "Flawless (100%)" : `${pct}%`,
          color: sc === TOTAL_ASSESSMENT_QUESTIONS ? "#059669" : pct >= 90 ? "#2563eb" : "#6366f1",
        };
      });

    const teacherRatings = Object.entries(feedbackRatingSums).map(([qId, val]) => ({
      id: qId,
      label:
        COUNSELLING_KEY.teacherRatings?.[qId]?.label ||
        qId.replace(/^(comp|tf)_/, "").replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()),
      labelHi: COUNSELLING_KEY.teacherRatings?.[qId]?.labelHi || "",
      averageRating: +(val.sum / val.count).toFixed(1),
      responseCount: val.count,
    }));

    res.json({
      cohort: {
        totalStudents,
        questionnairesCompleted: qCompletedCount,
        assessmentsCompleted: aCompletedCount,
        feedbacksCompleted: fCompletedCount,
        completionRate: totalStudents > 0 ? Math.round((qCompletedCount / totalStudents) * 100) : 0,
        averageScore: avgScore,
        flawlessScoreCount,
        highAptitudePercent,
      },
      charts: {
        subjectPassions: toChart(q1Counts, totalStudents, "q1", (i) => passionColors[i % passionColors.length]),
        joyfulActivities: toChart(q2Counts, totalStudents, "q2", () => "#059669"),
        superpowers: toChart(q3Counts, totalStudents, "q3", () => "#7c3aed"),
        workEnvironment: toChart(q4Counts, totalStudents, "q4", (i) => donutColors[i % donutColors.length]),
        careerTrajectories: toChart(q6Counts, totalStudents, "q6", () => "#e11d48"),
        scoreDistribution: { distribution: scoreDistributionList, averageScore: avgScore, maxScore, minScore },
        growthNeeds: toChart(q10Counts, totalStudents, "q10", () => "#0284c7"),
        teacherRatings,
      },
      innovations,
      roster,
    });
  } catch (error) {
    console.error("Error generating counselling cohort analytics:", error);
    res.status(500).json({ error: "Failed to generate analytics" });
  }
});

module.exports = router;
