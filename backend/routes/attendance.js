const express = require("express");
const mongoose = require("mongoose");
const { stableRecordId } = require("../utils/recordIdentity");
const router = express.Router();
const Attendance = require("../models/Attendance");
const CounsellingQuestionnaire = require("../models/CounsellingQuestionnaire");
const CounsellingAssessment = require("../models/CounsellingAssessment");
const CounsellingFeedback = require("../models/CounsellingFeedback");
const { counsellingRecordScope } = require("../utils/counsellingRecordScope");
const { academicStaff, academicStudent, requireAcademicSession, requireOwnAcademicRecord, requireStaffClass } = require("../middleware/academicAccess");
const Student = require("../models/Student");

// Helper to get formatted date string "YYYY-MM-DD"
const toDateString = (dateObj) => {
  const d = dateObj ? new Date(dateObj) : new Date();
  return d.toISOString().split("T")[0];
};

const STATUSES = ["present", "absent", "late", "excused"];
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function isValidDateString(ds) {
  if (typeof ds !== "string" || !DATE_RE.test(ds)) return false;
  const d = new Date(`${ds}T00:00:00.000Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === ds;
}

// "Today" in the school's timezone (India), so early-morning marking isn't rejected.
function todayInIndia() {
  return new Date(Date.now() + 5.5 * 3600 * 1000).toISOString().slice(0, 10);
}

// 1. Bulk mark attendance for a class on a given date
router.post("/bulk", requireAcademicSession("teacher"), requireStaffClass, async (req, res) => {
  try {
    const { classId, dateString, records } = req.body || {};

    if (!classId || !dateString || !Array.isArray(records) || records.length === 0) {
      return res.status(400).json({ error: "classId, dateString and a non-empty records array are required" });
    }
    if (!isValidDateString(dateString)) {
      return res.status(400).json({ error: "dateString must be a valid date in YYYY-MM-DD format" });
    }
    if (dateString > todayInIndia()) {
      return res.status(400).json({ error: "Attendance cannot be marked for a future date" });
    }

    const classDoc = req.schoolClass;

    const enrolled = new Set((classDoc.students || []).map(String));
    const problems = [];
    const seen = new Set();
    records.forEach((rec, i) => {
      const sid = rec && typeof rec.studentId === "string" ? rec.studentId.trim() : "";
      const status = rec?.status || "present";
      if (!sid) problems.push(`Record ${i + 1}: studentId is required`);
      else if (!enrolled.has(sid)) problems.push(`${sid} is not enrolled in this class`);
      else if (seen.has(sid)) problems.push(`${sid} appears more than once`);
      if (!STATUSES.includes(status)) problems.push(`${sid || `Record ${i + 1}`}: status must be one of ${STATUSES.join(", ")}`);
      seen.add(sid);
    });
    if (problems.length) {
      return res.status(400).json({ error: "Invalid attendance records", details: problems });
    }

    const attendanceDate = new Date(`${dateString}T00:00:00.000Z`);
    const now = new Date();
    const operations = records.map((rec) => ({
      updateOne: {
        filter: { studentId: rec.studentId.trim(), classId, dateString },
        update: {
          $setOnInsert: { _id: stableRecordId("Attendance", classDoc.schoolId, classId, rec.studentId.trim(), dateString) },
          $set: {
            studentId: rec.studentId.trim(),
            classId,
            className: classDoc.className,
            schoolId: classDoc.schoolId,
            teacherId: req.auth.identifier,
            date: attendanceDate,
            dateString,
            status: rec.status || "present",
            remarks: typeof rec.remarks === "string" ? rec.remarks : "",
            // bulkWrite skips the sync plugin's hooks: flag the change for cloud sync here.
            updatedAt: now,
            synced: false,
            isDeleted: false,
          },
        },
        upsert: true,
      },
    }));

    await Attendance.bulkWrite(operations);

    res.json({
      ok: true,
      message: `Marked attendance for ${operations.length} students on ${dateString}`,
      dateString,
      count: operations.length,
    });
  } catch (error) {
    console.error("Error saving bulk attendance:", error);
    res.status(500).json({ error: "Failed to save attendance" });
  }
});

// 2. Get attendance for a class on a specific date
router.get("/class/:classId", academicStaff, requireStaffClass, async (req, res) => {
  try {
    const { classId } = req.params;
    const dateString = req.query.dateString || toDateString(new Date());

    const records = await Attendance.find({ classId, schoolId: req.auth.schoolId, dateString }).lean();
    res.json({
      classId,
      dateString,
      records,
    });
  } catch (error) {
    console.error("Error fetching class daily attendance:", error);
    res.status(500).json({ error: "Failed to fetch attendance" });
  }
});

// 3. Get monthly attendance matrix for a class
router.get("/monthly/:classId", academicStaff, requireStaffClass, async (req, res) => {
  try {
    const { classId } = req.params;
    const now = new Date();
    const year = parseInt(req.query.year, 10) || now.getFullYear();
    const month = parseInt(req.query.month, 10) || now.getMonth() + 1; // 1-12

    const monthPrefix = `${year}-${String(month).padStart(2, "0")}`;

    const records = await Attendance.find({
      classId,
      schoolId: req.auth.schoolId,
      dateString: { $regex: `^${monthPrefix}` },
    }).lean();

    // Group by student
    const studentStats = {};
    records.forEach((rec) => {
      if (!studentStats[rec.studentId]) {
        studentStats[rec.studentId] = {
          studentId: rec.studentId,
          totalDays: 0,
          present: 0,
          absent: 0,
          late: 0,
          excused: 0,
          records: [],
        };
      }
      studentStats[rec.studentId].totalDays += 1;
      if (rec.status === "present" || rec.status === "late") {
        studentStats[rec.studentId].present += 1;
      }
      if (rec.status === "absent") {
        studentStats[rec.studentId].absent += 1;
      }
      if (rec.status === "late") {
        studentStats[rec.studentId].late += 1;
      }
      if (rec.status === "excused") {
        studentStats[rec.studentId].excused += 1;
      }
      studentStats[rec.studentId].records.push({
        date: rec.dateString,
        status: rec.status,
      });
    });

    // Compute percentages
    const result = Object.values(studentStats).map((s) => ({
      ...s,
      percentage: s.totalDays > 0 ? Math.round((s.present / s.totalDays) * 100) : 0,
    }));

    res.json({
      classId,
      year,
      month,
      monthPrefix,
      totalTrackedStudents: result.length,
      studentStats: result,
    });
  } catch (error) {
    console.error("Error fetching class monthly attendance:", error);
    res.status(500).json({ error: "Failed to fetch monthly attendance" });
  }
});

// 4. Get individual student monthly attendance overview
router.get("/student/:studentId/monthly", academicStudent, requireOwnAcademicRecord, async (req, res) => {
  try {
    const { studentId } = req.params;
    const now = new Date();
    const year = parseInt(req.query.year, 10) || now.getFullYear();
    const month = parseInt(req.query.month, 10) || now.getMonth() + 1;

    const monthPrefix = `${year}-${String(month).padStart(2, "0")}`;

    const records = await Attendance.find({
      studentId,
      schoolId: req.auth.schoolId,
      dateString: { $regex: `^${monthPrefix}` },
    }).lean();

    const totalDays = records.length;
    const presentDays = records.filter((r) => r.status === "present" || r.status === "late").length;
    const absentDays = records.filter((r) => r.status === "absent").length;
    const percentage = totalDays > 0 ? Math.round((presentDays / totalDays) * 100) : null;

    res.json({
      studentId,
      year,
      month,
      totalDays,
      presentDays,
      absentDays,
      percentage,
      records,
    });
  } catch (error) {
    console.error("Error fetching student monthly attendance:", error);
    res.status(500).json({ error: "Failed to fetch student attendance" });
  }
});

// 5. MASTER REPORT for School Teachers & DO Office:
// Combines Monthly Attendance % + Monthly Quiz Average Marks per student
router.get("/class/:classId/monthly-summary", academicStaff, requireStaffClass, async (req, res) => {
  try {
    const { classId } = req.params;
    const now = new Date();
    const year = parseInt(req.query.year, 10) || now.getFullYear();
    const month = parseInt(req.query.month, 10) || now.getMonth() + 1;

    const monthPrefix = `${year}-${String(month).padStart(2, "0")}`;
    const startOfMonth = new Date(year, month - 1, 1);
    const endOfMonth = new Date(year, month, 0, 23, 59, 59);

    const classDoc = req.schoolClass;

    // Find all enrolled students
    const studentIds = Array.isArray(classDoc.students) ? classDoc.students : [];
    const validStudentObjectIds = studentIds.filter((id) => mongoose.isValidObjectId(id));
    const studentQueryOr = [{ studentId: { $in: studentIds } }];
    if (validStudentObjectIds.length > 0) {
      studentQueryOr.push({ _id: { $in: validStudentObjectIds } });
    }
    const students = await Student.find({
      schoolId: req.auth.schoolId,
      $or: studentQueryOr,
    })
      .select("studentId name class batch schoolId profilePhoto quizAttempted")
      .lean();

    // Fetch all attendance records for this month
    const attendanceRecords = await Attendance.find({
      classId,
      schoolId: req.auth.schoolId,
      dateString: { $regex: `^${monthPrefix}` },
    }).lean();

    const attendanceMap = {};
    attendanceRecords.forEach((rec) => {
      if (!attendanceMap[rec.studentId]) {
        attendanceMap[rec.studentId] = { total: 0, present: 0 };
      }
      attendanceMap[rec.studentId].total += 1;
      if (rec.status === "present" || rec.status === "late") {
        attendanceMap[rec.studentId].present += 1;
      }
    });

    const counsellingFilter = {
      ...counsellingRecordScope(req.auth.schoolId),
      studentId: { $in: students.map((student) => student.studentId) },
    };
    const counsellingStages = await Promise.all(
      [CounsellingQuestionnaire, CounsellingAssessment, CounsellingFeedback].map(async (model) => {
        const records = await model.find(counsellingFilter).sort({ updatedAt: 1, _id: 1 }).select("studentId status").lean();
        return new Map(records.map(({ studentId, status }) => [studentId, status]));
      })
    );

    // Compile summary for each student
    const summary = students.map((s) => {
      // 1. Attendance stats
      const aStat = attendanceMap[s.studentId] || { total: 0, present: 0 };
      const attendancePercent = aStat.total > 0 ? Math.round((aStat.present / aStat.total) * 100) : null;

      // 2. Quiz attempts in this month
      const monthlyQuizzes = (s.quizAttempted || []).filter((q) => {
        if (!q.attemptedAt) return false;
        const d = new Date(q.attemptedAt);
        return d >= startOfMonth && d <= endOfMonth;
      });

      let quizScoresTotal = 0;
      let quizCount = monthlyQuizzes.length;

      monthlyQuizzes.forEach((attempt) => {
        const correct = attempt.score?.correct || 0;
        const incorrect = attempt.score?.incorrect || 0;
        const total = correct + incorrect + (attempt.score?.unattempted || 0);
        if (total > 0) {
          quizScoresTotal += (correct / total) * 100;
        }
      });

      const avgQuizScore = quizCount > 0 ? Math.round(quizScoresTotal / quizCount) : null;

      // Status indicator for teacher & DO office
      let statusIndicator = "on_track";
      if (attendancePercent !== null && attendancePercent < 75) {
        statusIndicator = "low_attendance";
      } else if (avgQuizScore !== null && avgQuizScore < 40) {
        statusIndicator = "needs_academic_support";
      }

      const stages = counsellingStages.map((stage) => stage.get(s.studentId));
      const counsellingStatus = stages.every((status) => status === "completed")
        ? "complete"
        : stages.some(Boolean) ? "in_progress" : "not_started";

      return {
        studentId: s.studentId,
        counsellingStatus,
        name: s.name,
        class: s.class || classDoc.className,
        attendance: {
          totalDays: aStat.total,
          presentDays: aStat.present,
          percentage: attendancePercent,
        },
        quizzes: {
          attemptsCount: quizCount,
          averageScorePercentage: avgQuizScore,
        },
        statusIndicator,
      };
    });

    // Class level averages
    const validAttendances = summary.filter((s) => s.attendance.percentage !== null).map((s) => s.attendance.percentage);
    const validScores = summary.filter((s) => s.quizzes.averageScorePercentage !== null).map((s) => s.quizzes.averageScorePercentage);

    const classAverageAttendance =
      validAttendances.length > 0
        ? Math.round(validAttendances.reduce((a, b) => a + b, 0) / validAttendances.length)
        : 0;

    const classAverageScore =
      validScores.length > 0
        ? Math.round(validScores.reduce((a, b) => a + b, 0) / validScores.length)
        : 0;

    res.json({
      classId,
      className: classDoc.className,
      subject: classDoc.subject,
      schoolId: classDoc.schoolId,
      year,
      month,
      monthName: startOfMonth.toLocaleString("en-IN", { month: "long" }),
      classMetrics: {
        totalEnrolled: students.length,
        averageAttendancePercentage: classAverageAttendance,
        averageQuizScorePercentage: classAverageScore,
      },
      students: summary,
    });
  } catch (error) {
    console.error("Error generating monthly class summary:", error);
    res.status(500).json({ error: "Failed to generate monthly summary" });
  }
});

module.exports = router;
