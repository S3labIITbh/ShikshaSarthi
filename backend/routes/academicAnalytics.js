const express = require("express");
const router = express.Router();
const ExamResult = require("../models/ExamResult");
const Attendance = require("../models/Attendance");
const Student = require("../models/Student");
const { academicStaff, requireStaffClass } = require("../middleware/academicAccess");

// State-board attendance eligibility threshold.
const ATTENDANCE_THRESHOLD = 75;

// High-yield revision topics for the Class XI/XII (CG Board / CBSE) syllabus.
// Only offered for senior-secondary classes; other classes get none rather than
// another grade's syllabus.
const SENIOR_HIGH_YIELD_TOPICS = {
  physics: [
    { topic: "Semiconductor Electronics & Logic Gates", weightage: "7-8 marks", why: "Diagrams & conceptual theory with low mathematical complexity" },
    { topic: "Ray Optics & Optical Instruments", weightage: "8-9 marks", why: "Prism formula, astronomical telescope & compound microscope ray diagrams" },
    { topic: "Electrostatics & Current Electricity", weightage: "12-14 marks", why: "Coulomb's Law, Gauss Theorem & Wheatstone Bridge circuit problems" },
  ],
  chemistry: [
    { topic: "Solutions & Electrochemistry", weightage: "12 marks", why: "Direct formula numericals (Raoult's Law & Nernst Equation)" },
    { topic: "Coordination Compounds", weightage: "7 marks", why: "IUPAC nomenclature, Werner's theory & VBT magnetic properties" },
    { topic: "Biomolecules", weightage: "6-7 marks", why: "High-scoring theoretical questions on glucose, proteins & nucleic acids" },
  ],
  streamSubject: [
    { topic: "Matrices & Determinants / Human Reproduction", weightage: "12-14 marks", why: "Matrix inversion step-marking or Reproduction diagrams" },
    { topic: "Linear Programming (LPP) / Genetics", weightage: "10-18 marks", why: "Guaranteed graphical solution or Punnett squares" },
    { topic: "Vector Algebra / Biotechnology Principles", weightage: "10-12 marks", why: "Direct formula distance between skew lines or PCR steps" },
  ],
  vocational: [
    { topic: "Practical Equipment Handling & Safety Protocols", weightage: "15 marks", why: "Applied operational procedures" },
    { topic: "Client Communication & Workplace Ethics", weightage: "10 marks", why: "Direct short-answer scoring" },
  ],
  english: [
    { topic: "Reading Comprehension & Note-Making", weightage: "20 marks", why: "Direct text extraction scoring without rote memorization" },
    { topic: "Formal Notice, Letter & Report Writing", weightage: "15 marks", why: "Format-driven marks easily secured with structured templates" },
    { topic: "Flamingo & Vistas Character Analyses", weightage: "20 marks", why: "Key central themes & moral dilemmas of prescribed lessons" },
  ],
  hindi: [
    { topic: "अपठित गद्यांश एवं काव्यांश", weightage: "16 marks", why: "मूल्यांकन एवं अर्थग्रहण आधारित सीधे अंक" },
    { topic: "रचनात्मक एवं व्यावहारिक लेखन (पत्र/निबंध)", weightage: "15 marks", why: "प्रारूप एवं भाषा शैली आधारित पक्के अंक" },
    { topic: "आरोह एवं वितान पाठ्यपुस्तक प्रश्नोत्तर", weightage: "30 marks", why: "प्रमुख कविताओं एवं कहानियों के केंद्रीय भाव" },
  ],
};

const round1 = (n) => Math.round(n * 10) / 10;
const mean = (arr) => (arr.length ? arr.reduce((a, b) => a + b, 0) / arr.length : 0);

/** A mark is "absent" when blank/null/"AB"; absent marks are excluded from averages. */
function markValue(raw) {
  if (raw === null || raw === undefined || raw === "") return null;
  if (typeof raw === "string" && raw.trim().toUpperCase() === "AB") return null;
  const n = Number(raw);
  return Number.isFinite(n) ? n : null;
}

const subjectMax = (sub, exam) => sub.maxMarks || exam.maxMarksPerSubject || 0;
const subjectPass = (sub, exam) => sub.passMarks || Math.ceil(subjectMax(sub, exam) * 0.33);

function displaySubjectName(sub, score) {
  if (sub.key === "streamSubject" && score?.stream) {
    return score.stream === "Maths" ? "Mathematics" : score.stream;
  }
  if (sub.key === "vocational" && score?.vocationalTrade) return score.vocationalTrade;
  return sub.name;
}

/** Pearson correlation; null unless there are >= 3 points with variance on both axes. */
function correlation(points) {
  const n = points.length;
  if (n < 3) return null;
  let sumX = 0, sumY = 0, sumXY = 0, sumX2 = 0, sumY2 = 0;
  for (const { x, y } of points) {
    sumX += x; sumY += y; sumXY += x * y; sumX2 += x * x; sumY2 += y * y;
  }
  const varX = n * sumX2 - sumX * sumX;
  const varY = n * sumY2 - sumY * sumY;
  if (varX <= 0 || varY <= 0) return null;
  const r = (n * sumXY - sumX * sumY) / Math.sqrt(varX * varY);
  const slope = (n * sumXY - sumX * sumY) / varX;
  const intercept = (sumY - slope * sumX) / n;
  return { r: Math.round(r * 100) / 100, slope: Math.round(slope * 100) / 100, intercept: round1(intercept), n };
}

// GET /api/academic-analytics/class/:classId: Deep multi-dimensional analytics
router.get("/class/:classId", academicStaff, requireStaffClass, async (req, res) => {
  try {
    const { classId } = req.params;

    const exams = await ExamResult.find({ classId, schoolId: req.auth.schoolId }).sort({ createdAt: 1 }).lean();
    if (exams.length === 0) {
      return res.status(404).json({ success: false, message: `No exam records found for class ${classId}` });
    }

    // Students of this class only (never "every student with the same class number").
    const cls = req.schoolClass;
    const schoolId = cls?.schoolId || exams[0].schoolId;
    const students = await Student.find({
      schoolId,
      $or: [{ classes: classId }, { studentId: { $in: cls?.students || [] } }],
    }).lean();

    // Attendance per student for this class.
    const attendanceRecords = await Attendance.find({ classId, schoolId }).lean();
    const attendanceByStudent = {};
    for (const att of attendanceRecords) {
      const a = (attendanceByStudent[att.studentId] ||= { totalDays: 0, presentDays: 0, lateDays: 0, absentDays: 0, excusedDays: 0 });
      a.totalDays++;
      if (att.status === "present") a.presentDays++;
      else if (att.status === "late") a.lateDays++;
      else if (att.status === "absent") a.absentDays++;
      else if (att.status === "excused") a.excusedDays++;
    }

    const termProgression = exams.map((ex) => {
      const scores = ex.studentScores || [];
      const passed = scores.filter((s) => s.result === "PASS").length;
      return {
        examId: ex.examId,
        examName: ex.examName,
        month: ex.month,
        academicYear: ex.academicYear,
        maxMarksPerSubject: ex.maxMarksPerSubject,
        totalMaxMarks: ex.totalMaxMarks,
        classAveragePercentage: round1(mean(scores.map((s) => s.percentage || 0))),
        passRate: scores.length ? Math.round((passed / scores.length) * 100) : 0,
        enrolled: scores.length,
        passed,
        actionNeeded: scores.length - passed,
        failed: scores.filter((s) => s.result === "FAIL").length,
      };
    });

    const isMulti = (e) => e.examType !== "class_test" && e.subjectScope !== "single_subject" && (e.subjects || []).length > 1;
    const multiSubjectExams = exams.filter(isMulti);
    const quarterlyExam = multiSubjectExams.find((e) => e.examType === "quarterly");
    const defaultBenchmarkExam = quarterlyExam || multiSubjectExams[multiSubjectExams.length - 1] || exams[exams.length - 1];

    const selectedExam = (req.query.examId && exams.find((e) => e.examId === req.query.examId)) || defaultBenchmarkExam;
    // Radar charts need several subjects: a single-subject class test falls back to the benchmark exam.
    const baselineExam = isMulti(selectedExam) ? selectedExam : defaultBenchmarkExam;
    const latestExam = selectedExam;
    const examSubjects = baselineExam.subjects || [];

    const isSenior = /^(11|12)$/.test(String(cls?.className || latestExam.className || ""));

    // Class-average radar from the baseline exam (absent marks excluded).
    const classAverageSpider = examSubjects.map((sub) => {
      const max = subjectMax(sub, baselineExam);
      const pcts = (baselineExam.studentScores || [])
        .map((sc) => markValue(sc.marks?.[sub.key]))
        .filter((v) => v !== null && max > 0)
        .map((v) => (v / max) * 100);
      return { subject: sub.name, key: sub.key, classAverage: round1(mean(pcts)), fullMark: 100 };
    });

    // Top scorer per subject in the selected exam, used to suggest peer mentors.
    const topScorers = {};
    for (const sub of latestExam.subjects || []) {
      const ranked = (latestExam.studentScores || [])
        .map((s) => ({ s, v: markValue(s.marks?.[sub.key]) }))
        .filter((x) => x.v !== null)
        .sort((a, b) => b.v - a.v);
      if (ranked.length) {
        topScorers[sub.key] = {
          rollNo: ranked[0].s.rollNo,
          studentName: ranked[0].s.studentName,
          marks: ranked[0].v,
          maxMarks: subjectMax(sub, latestExam),
          subjectName: sub.name,
        };
      }
    }

    const findStudentDoc = (score) =>
      students.find(
        (s) =>
          (score.studentId && s.studentId === score.studentId) ||
          (!score.studentId && (String(s.username) === String(score.rollNo) || String(s.metadata?.rollNo) === String(score.rollNo)))
      );

    const studentProfiles = [];
    const correlationData = [];

    for (const latestScore of latestExam.studentScores || []) {
      const rollNo = String(latestScore.rollNo);
      const studentDoc = findStudentDoc(latestScore);
      const studentId = latestScore.studentId || studentDoc?.studentId || "";
      const studentName = latestScore.studentName;
      const stream = latestScore.stream || studentDoc?.metadata?.stream || "";
      const vocationalTrade = latestScore.vocationalTrade || studentDoc?.metadata?.vocationalTrade || "";

      // Attendance (null when no attendance has been recorded for this student).
      const att = attendanceByStudent[studentId] || { totalDays: 0, presentDays: 0, lateDays: 0, absentDays: 0, excusedDays: 0 };
      const effectivePresent = att.presentDays + att.lateDays;
      const attendanceRate = att.totalDays > 0 ? Math.round((effectivePresent / att.totalDays) * 100) : null;
      const attendanceTier =
        attendanceRate === null
          ? "No attendance data"
          : attendanceRate < ATTENDANCE_THRESHOLD
          ? `Critical (<${ATTENDANCE_THRESHOLD}% State Alert)`
          : attendanceRate < 85
          ? "Moderate Warning"
          : "Good";

      const examHistory = exams.map((ex) => {
        const sc = (ex.studentScores || []).find((s) =>
          studentId ? s.studentId === studentId : String(s.rollNo) === rollNo
        );
        return {
          examId: ex.examId,
          examName: ex.examName,
          month: ex.month,
          maxMarksPerSubject: ex.maxMarksPerSubject,
          totalMaxMarks: ex.totalMaxMarks,
          marks: sc?.marks || null,
          totalMarks: sc?.totalMarks || 0,
          percentage: sc?.percentage || 0,
          division: sc?.division || "",
          result: sc?.result || "",
          attempted: Boolean(sc),
        };
      });

      // Radar and strengths use this student's row from the baseline exam, so the
      // student and class-average series always come from the same exam.
      const baselineScore =
        baselineExam === latestExam
          ? latestScore
          : (baselineExam.studentScores || []).find((s) => (studentId ? s.studentId === studentId : String(s.rollNo) === rollNo));
      const bm = baselineScore?.marks || {};

      const subjectScoresList = examSubjects
        .map((sub) => {
          const v = markValue(bm[sub.key]);
          const max = subjectMax(sub, baselineExam);
          return {
            key: sub.key,
            name: displaySubjectName(sub, baselineScore || latestScore),
            pct: v !== null && max > 0 ? Math.round((v / max) * 100) : null,
            marks: v,
            max,
            passMarks: subjectPass(sub, baselineExam),
          };
        })
        .filter((s) => s.pct !== null)
        .sort((a, b) => b.pct - a.pct);

      const spiderChartData = examSubjects.map((sub) => {
        const v = markValue(bm[sub.key]);
        const max = subjectMax(sub, baselineExam);
        return {
          subject: sub.name,
          studentScore: v !== null && max > 0 ? Math.round((v / max) * 100) : 0,
          classAverage: classAverageSpider.find((c) => c.key === sub.key)?.classAverage || 0,
          fullMark: 100,
        };
      });

      const strongest = subjectScoresList[0] || null;
      const weakest = subjectScoresList[subjectScoresList.length - 1] || null;
      const failingSubjects = subjectScoresList.filter((s) => s.marks < s.passMarks);

      const attemptedHistory = examHistory.filter((e) => e.attempted);
      const firstPct = attemptedHistory[0]?.percentage || 0;
      const currentPct = latestScore.percentage || 0;
      let trajectory = "Steady";
      if (attemptedHistory.length < 2) trajectory = "Not enough exams";
      else if (currentPct > firstPct + 10) trajectory = "Rapid Growth 🚀";
      else if (currentPct > firstPct + 3) trajectory = "Improving 📈";
      else if (currentPct < firstPct - 5) trajectory = "Declining ⚠️";

      const highMarks = currentPct >= 50;
      let quadrant;
      let riskTier;
      if (attendanceRate === null) {
        quadrant = highMarks ? "Achieving (no attendance data)" : "Academic Gap (no attendance data)";
        riskTier = highMarks ? "Low Risk" : "Medium Risk (Remedial Support Needed)";
      } else if (attendanceRate >= ATTENDANCE_THRESHOLD && highMarks) {
        quadrant = "Q1: Consistent Achievers (High Attendance, High Marks)";
        riskTier = "Low Risk";
      } else if (attendanceRate < ATTENDANCE_THRESHOLD && highMarks) {
        quadrant = "Q2: Truancy Risk (Low Attendance, High Marks)";
        riskTier = "Medium Risk (Attendance Alert)";
      } else if (attendanceRate >= ATTENDANCE_THRESHOLD) {
        quadrant = "Q3: Academic Gap (High Attendance, Low Marks)";
        riskTier = "Medium Risk (Remedial Support Needed)";
      } else {
        quadrant = "Q4: Critical Multi-Factor Risk (Low Attendance, Low Marks)";
        riskTier = "High Critical Risk";
      }

      // Peer mentor: this exam's top scorer in the student's weakest subject (never themself).
      const mentorCandidate = weakest ? topScorers[weakest.key] : null;
      const peerMentor = mentorCandidate && String(mentorCandidate.rollNo) !== rollNo ? mentorCandidate : null;
      const highYieldTopics = isSenior && weakest ? SENIOR_HIGH_YIELD_TOPICS[weakest.key] || [] : [];

      const attText = attendanceRate === null ? "not recorded" : `${attendanceRate}%`;
      let recommendation;
      if (riskTier === "High Critical Risk") {
        recommendation = `Attendance is ${attText} and marks are low${failingSubjects.length ? ` (below pass marks in ${failingSubjects.map((s) => s.name).join(", ")})` : ""}. Arrange a parent-teacher meeting about attendance and add foundational reinforcement sessions.`;
      } else if (riskTier === "Medium Risk (Remedial Support Needed)") {
        recommendation = weakest
          ? `Needs support in ${weakest.name} (${weakest.pct}%). Provide targeted practice${peerMentor ? ` and peer study with ${peerMentor.studentName}` : ""}.`
          : "Needs academic support; no subject marks recorded in the benchmark exam.";
      } else if (riskTier === "Medium Risk (Attendance Alert)") {
        recommendation = `Good marks (${currentPct}%) but attendance (${attText}) is under the ${ATTENDANCE_THRESHOLD}% threshold. Counsel on regular attendance to protect exam eligibility.`;
      } else {
        recommendation = `Performing well (${currentPct}%)${strongest ? `; strongest subject is ${strongest.name} (${strongest.pct}%)` : ""}. Encourage advanced practice.`;
      }

      // Pass deficit per failing subject.
      let totalPassDeficitMarks = 0;
      const failingSubjectDetails = failingSubjects.map((s) => {
        const deficit = s.passMarks - s.marks;
        totalPassDeficitMarks += deficit;
        return { subject: s.name, marks: s.marks, maxMarks: s.max, passMarks: s.passMarks, deficit };
      });

      // Consecutive present days needed to reach 75%: (p + x) / (t + x) >= 0.75.
      let consecutiveDaysNeededFor75 = 0;
      if (attendanceRate !== null && attendanceRate < ATTENDANCE_THRESHOLD) {
        consecutiveDaysNeededFor75 = Math.max(1, Math.ceil(3 * att.totalDays - 4 * effectivePresent));
      }

      let counselingCategory = "SECURE_PASS";
      let counselingHeadline = "On track";
      let whatTheyLack = "No subject below pass marks in the benchmark exam.";
      let whatTheyNeed = "Continue regular practice with previous years' papers and mock tests.";
      if (failingSubjectDetails.length > 0) {
        const subjects = failingSubjectDetails.map((f) => f.subject).join(", ");
        if (totalPassDeficitMarks <= 6) {
          counselingCategory = "QUICK_WIN_BORDERLINE";
          counselingHeadline = `Only ${totalPassDeficitMarks} marks below pass in ${subjects}`;
          whatTheyLack = `Close to pass marks in ${subjects}.`;
          whatTheyNeed = highYieldTopics[0]
            ? `Short focused revision (e.g. ${highYieldTopics[0].topic}) and practice questions.`
            : "Short focused revision and practice questions in these subjects.";
        } else if (attendanceRate !== null && attendanceRate < ATTENDANCE_THRESHOLD) {
          counselingCategory = "ATTENDANCE_CRITICAL";
          counselingHeadline = `Attendance ${attendanceRate}% with subjects below pass marks`;
          whatTheyLack = `Absent ${att.absentDays} recorded day(s); below pass marks in ${subjects}.`;
          whatTheyNeed = `Parent-teacher meeting and ${consecutiveDaysNeededFor75} consecutive days of attendance to reach ${ATTENDANCE_THRESHOLD}%${peerMentor ? `, with peer study alongside ${peerMentor.studentName}` : ""}.`;
        } else {
          counselingCategory = "FOUNDATIONAL_GAP";
          counselingHeadline = weakest ? `Gap in ${weakest.name} (${weakest.pct}%)` : "Subjects below pass marks";
          whatTheyLack = `Below pass marks in ${subjects}.`;
          whatTheyNeed = `Remedial sessions with the subject teacher${peerMentor ? ` and peer study with ${peerMentor.studentName} (Roll ${peerMentor.rollNo})` : ""}.`;
        }
      }

      studentProfiles.push({
        studentId,
        rollNo,
        studentName,
        stream,
        vocationalTrade,
        attendance: { ...att, attendanceRate, attendanceTier },
        currentPerformance: {
          totalMarks: latestScore.totalMarks,
          percentage: latestScore.percentage,
          division: latestScore.division,
          result: latestScore.result,
        },
        spiderChartData,
        subjectScoresList,
        strongestSubject: strongest,
        weakestSubject: weakest,
        failingSubjects,
        examHistory,
        trajectory,
        quadrant,
        riskTier,
        recommendation,
        counselingDossier: {
          category: counselingCategory,
          headline: counselingHeadline,
          whatTheyLack,
          whatTheyNeed,
          totalPassDeficitMarks,
          failingSubjectDetails,
          consecutiveDaysNeededFor75,
          peerMentor,
          highYieldTopics,
        },
      });

      correlationData.push({
        rollNo,
        studentName,
        stream,
        attendanceRate,
        academicScore: latestScore.percentage,
        result: latestScore.result,
        division: latestScore.division,
        riskTier,
      });
    }

    // Subject insights for the selected exam (or the benchmark if it is single-subject).
    const insightsExam = isMulti(latestExam) || (latestExam.subjects || []).length > 1 ? latestExam : baselineExam;
    const subjectInsights = (insightsExam.subjects || []).map((sub) => {
      const max = subjectMax(sub, insightsExam);
      const passMarks = subjectPass(sub, insightsExam);
      const rows = (insightsExam.studentScores || [])
        .map((st) => ({ st, v: markValue(st.marks?.[sub.key]) }))
        .filter((x) => x.v !== null);
      const marks = rows.map((r) => r.v);
      const passed = marks.filter((m) => m >= passMarks).length;
      const avgScore = round1(mean(marks));
      const avgPercentage = max > 0 ? Math.round((avgScore / max) * 100) : 0;

      const weakStudentsList = rows
        .filter(({ v }) => v < passMarks || (max > 0 && (v / max) * 100 < 45))
        .map(({ st, v }) => {
          const pct = max > 0 ? Math.round((v / max) * 100) : 0;
          const sId = st.studentId || findStudentDoc(st)?.studentId || "";
          const a = attendanceByStudent[sId];
          const rate = a && a.totalDays > 0 ? Math.round(((a.presentDays + a.lateDays) / a.totalDays) * 100) : null;
          let diagnosis = "Concept Retention Deficit";
          let recommendedIntervention = "Assign targeted remedial exercises and peer tutor pairing.";
          if (rate !== null && rate < ATTENDANCE_THRESHOLD) {
            diagnosis = "Chronic Absenteeism Impact";
            recommendedIntervention = "Parent counselling and an attendance recovery plan.";
          } else if (pct < 30) {
            diagnosis = "Severe Foundational Deficit";
            recommendedIntervention = "One-on-one diagnostic session with the subject teacher on basic concepts.";
          }
          return {
            rollNo: st.rollNo,
            studentName: st.studentName,
            stream: st.stream || "",
            marks: v,
            maxMarks: max,
            percentage: pct,
            passMarks,
            isFailing: v < passMarks,
            gapFromPass: Math.max(0, passMarks - v),
            gapFromClassAvg: Math.max(0, avgPercentage - pct),
            attendanceRate: rate,
            absentDays: a?.absentDays || 0,
            diagnosis,
            recommendedIntervention,
          };
        })
        .sort((a, b) => a.marks - b.marks);

      return {
        key: sub.key,
        subject: sub.name,
        name: sub.name,
        nameHindi: sub.nameHindi,
        teacher: sub.teacher,
        maxMarks: max,
        passMarks,
        enrolled: (insightsExam.studentScores || []).length,
        present: marks.length,
        passed,
        failed: marks.length - passed,
        passRate: marks.length ? Math.round((passed / marks.length) * 100) : 0,
        avgScore,
        avgPercentage,
        highestScore: marks.length ? Math.max(...marks) : 0,
        lowestScore: marks.length ? Math.min(...marks) : 0,
        highest: marks.length ? Math.max(...marks) : 0,
        lowest: marks.length ? Math.min(...marks) : 0,
        weakCount: weakStudentsList.length,
        weakStudentsList,
        failedStudentList: weakStudentsList.filter((s) => s.isFailing),
      };
    });

    const total = studentProfiles.length;
    const failingStudents = studentProfiles.filter((s) => s.currentPerformance.result === "FAIL");
    const quickWinCandidates = failingStudents.filter((s) => (s.counselingDossier.totalPassDeficitMarks || 0) <= 6);
    const attendanceRiskStudents = studentProfiles.filter(
      (s) => s.attendance.attendanceRate !== null && s.attendance.attendanceRate < ATTENDANCE_THRESHOLD
    );

    const mission100 = {
      totalStudents: total,
      currentPassed: total - failingStudents.length,
      currentFailed: failingStudents.length,
      currentPassRate: total ? Math.round(((total - failingStudents.length) / total) * 100) : 0,
      targetPassRate: 100,
      totalClassDeficitMarks: studentProfiles.reduce((sum, s) => sum + (s.counselingDossier.totalPassDeficitMarks || 0), 0),
      quickWinCount: quickWinCandidates.length,
      quickWinStudents: quickWinCandidates.map((s) => ({
        rollNo: s.rollNo,
        studentName: s.studentName,
        stream: s.stream,
        deficitMarks: s.counselingDossier.totalPassDeficitMarks,
        weakestSubject: s.weakestSubject?.name || "",
        attendanceRate: s.attendance.attendanceRate,
      })),
      attendanceRiskCount: attendanceRiskStudents.length,
      attendanceRiskStudents: attendanceRiskStudents.map((s) => ({
        rollNo: s.rollNo,
        studentName: s.studentName,
        attendanceRate: s.attendance.attendanceRate,
        daysAbsent: s.attendance.absentDays,
        daysNeededFor75: s.counselingDossier.consecutiveDaysNeededFor75 || 0,
      })),
      // The school sets its own remedial timetable; none is invented here.
      remedialSchedule: [],
    };

    // Attendance vs marks correlation, only over students with recorded attendance.
    const corrPoints = correlationData
      .filter((d) => d.attendanceRate !== null)
      .map((d) => ({ x: d.attendanceRate, y: d.academicScore || 0 }));
    const corr = correlation(corrPoints);
    const withAtt = correlationData.filter((d) => d.attendanceRate !== null);
    const statisticalAnalysis = {
      correlationCoefficient: corr ? corr.r : null,
      correlationStrength: !corr
        ? "Insufficient data"
        : Math.abs(corr.r) >= 0.7
        ? `Strong ${corr.r > 0 ? "Positive" : "Negative"} Correlation`
        : Math.abs(corr.r) >= 0.4
        ? "Moderate Correlation"
        : "Weak Correlation",
      regressionFormula: corr ? `Academic Score (%) = ${corr.slope} × Attendance (%) + (${corr.intercept})` : "",
      slope: corr ? corr.slope : null,
      intercept: corr ? corr.intercept : null,
      sampleSize: corrPoints.length,
      quadrants: {
        q1_highAttendance_highScore: withAtt.filter((d) => d.attendanceRate >= ATTENDANCE_THRESHOLD && d.academicScore >= 50).length,
        q2_lowAttendance_highScore: withAtt.filter((d) => d.attendanceRate < ATTENDANCE_THRESHOLD && d.academicScore >= 50).length,
        q3_highAttendance_lowScore: withAtt.filter((d) => d.attendanceRate >= ATTENDANCE_THRESHOLD && d.academicScore < 50).length,
        q4_lowAttendance_lowScore: withAtt.filter((d) => d.attendanceRate < ATTENDANCE_THRESHOLD && d.academicScore < 50).length,
      },
    };

    const examSummary = (ex) => ({
      examId: ex.examId,
      examName: ex.examName,
      month: ex.month,
      academicYear: ex.academicYear,
      examType: ex.examType,
      status: ex.status,
      subjectScope: ex.subjectScope || "all_subjects",
      totalMaxMarks: ex.totalMaxMarks,
      maxMarksPerSubject: ex.maxMarksPerSubject,
      isMultiSubject: (ex.subjects || []).length > 1,
    });

    const attRates = studentProfiles.map((s) => s.attendance.attendanceRate).filter((r) => r !== null);

    res.json({
      success: true,
      classId,
      className: cls?.className || latestExam.className || "",
      section: cls?.section || latestExam.section || "",
      totalStudents: total,
      activeExam: examSummary(latestExam),
      availableExams: exams.map(examSummary),
      statisticalAnalysis,
      classAverageSpider,
      termProgression,
      subjectInsights,
      correlationData,
      studentProfiles,
      mission100,
      summaryMetrics: {
        totalEnrolled: total,
        averageAttendance: attRates.length ? round1(mean(attRates)) : null,
        averageAcademicScore: round1(mean(studentProfiles.map((s) => s.currentPerformance.percentage || 0))),
        criticalAttendanceCount: attendanceRiskStudents.length,
        atRiskStudentsCount: studentProfiles.filter(
          (s) => s.riskTier === "High Critical Risk" || s.currentPerformance.result === "FAIL"
        ).length,
        distinctionCount: studentProfiles.filter((s) => s.currentPerformance.division === "I").length,
      },
    });
  } catch (err) {
    console.error("Error in academic analytics engine:", err);
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;
