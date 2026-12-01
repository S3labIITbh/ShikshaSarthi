const express = require("express");
const mongoose = require("mongoose");
const router = express.Router();
const Attendance = require("../models/Attendance");
const ClassModel = require("../models/Class");
const Student = require("../models/Student");
const Quiz = require("../models/Quiz");

// Helper to get formatted date string "YYYY-MM-DD"
const toDateString = (dateObj) => {
  const d = dateObj ? new Date(dateObj) : new Date();
  return d.toISOString().split("T")[0];
};

// 1. Bulk mark attendance for a class on a given date
router.post("/bulk", async (req, res) => {
  try {
    const { classId, teacherId, dateString, records } = req.body;

    if (!classId || !dateString || !Array.isArray(records)) {
      return res.status(400).json({ error: "classId, dateString and records array are required" });
    }

    const classDoc = await ClassModel.findOne({ classId }).lean();
    if (!classDoc) {
      return res.status(404).json({ error: "Class not found" });
    }

    const attendanceDate = new Date(`${dateString}T00:00:00.000Z`);
    const schoolId = classDoc.schoolId;
    const className = classDoc.className;

    const operations = records.map((rec) => ({
      updateOne: {
        filter: {
          studentId: rec.studentId,
          classId,
          dateString,
        },
        update: {
          $set: {
            studentId: rec.studentId,
            classId,
            className,
            schoolId,
            teacherId: teacherId || classDoc.teacherId,
            date: attendanceDate,
            dateString,
            status: rec.status || "present",
            remarks: rec.remarks || "",
          },
        },
        upsert: true,
      },
    }));

    if (operations.length > 0) {
      await Attendance.bulkWrite(operations);
    }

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
router.get("/class/:classId", async (req, res) => {
  try {
    const { classId } = req.params;
    const dateString = req.query.dateString || toDateString(new Date());

    const records = await Attendance.find({ classId, dateString }).lean();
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
router.get("/monthly/:classId", async (req, res) => {
  try {
    const { classId } = req.params;
    const now = new Date();
    const year = parseInt(req.query.year, 10) || now.getFullYear();
    const month = parseInt(req.query.month, 10) || now.getMonth() + 1; // 1-12

    const monthPrefix = `${year}-${String(month).padStart(2, "0")}`;

    const records = await Attendance.find({
      classId,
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
router.get("/student/:studentId/monthly", async (req, res) => {
  try {
    const { studentId } = req.params;
    const now = new Date();
    const year = parseInt(req.query.year, 10) || now.getFullYear();
    const month = parseInt(req.query.month, 10) || now.getMonth() + 1;

    const monthPrefix = `${year}-${String(month).padStart(2, "0")}`;

    const records = await Attendance.find({
      studentId,
      dateString: { $regex: `^${monthPrefix}` },
    }).lean();

    const totalDays = records.length;
    const presentDays = records.filter((r) => r.status === "present" || r.status === "late").length;
    const absentDays = records.filter((r) => r.status === "absent").length;
    const percentage = totalDays > 0 ? Math.round((presentDays / totalDays) * 100) : 100;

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
router.get("/class/:classId/monthly-summary", async (req, res) => {
  try {
    const { classId } = req.params;
    const now = new Date();
    const year = parseInt(req.query.year, 10) || now.getFullYear();
    const month = parseInt(req.query.month, 10) || now.getMonth() + 1;

    const monthPrefix = `${year}-${String(month).padStart(2, "0")}`;
    const startOfMonth = new Date(year, month - 1, 1);
    const endOfMonth = new Date(year, month, 0, 23, 59, 59);

    const classDoc = await ClassModel.findOne({ classId }).lean();
    if (!classDoc) {
      return res.status(404).json({ error: "Class not found" });
    }

    // Find all enrolled students
    const studentIds = Array.isArray(classDoc.students) ? classDoc.students : [];
    const validStudentObjectIds = studentIds.filter((id) => mongoose.isValidObjectId(id));
    const studentQueryOr = [{ studentId: { $in: studentIds } }];
    if (validStudentObjectIds.length > 0) {
      studentQueryOr.push({ _id: { $in: validStudentObjectIds } });
    }
    const students = await Student.find({
      $or: studentQueryOr,
    })
      .select("studentId name class batch schoolId profilePhoto quizAttempted")
      .lean();

    // Fetch all attendance records for this month
    const attendanceRecords = await Attendance.find({
      classId,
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

      return {
        studentId: s.studentId,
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
