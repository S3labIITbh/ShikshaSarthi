const Class = require("../models/Class");
const { requireSession } = require("./auth");

function requireAcademicSession(...roles) {
  const authenticate = requireSession(...roles);
  return (req, res, next) => authenticate(req, res, () => {
    if (!req.auth.schoolId) return res.status(403).json({ error: "School access denied" });
    next();
  });
}

const academicStaff = requireAcademicSession("teacher", "schooladmin");
const academicStudent = requireAcademicSession("student");

function staffClassFilter(auth) {
  return {
    schoolId: auth.schoolId,
    ...(auth.role === "teacher" ? { teacherId: auth.identifier } : {}),
  };
}

function findStaffClass(auth, classId) {
  return Class.findOne({ ...staffClassFilter(auth), classId }).lean();
}

async function requireStaffClass(req, res, next) {
  const classId = req.params.classId ?? req.body?.classId;
  if (typeof classId !== "string" || !classId.trim()) {
    return res.status(400).json({ error: "Class ID is required" });
  }
  const schoolClass = await findStaffClass(req.auth, classId);
  if (!schoolClass) return res.status(404).json({ error: "Class not found" });
  req.schoolClass = schoolClass;
  next();
}

function requireOwnAcademicRecord(req, res, next) {
  if (req.params.studentId !== req.auth.identifier) {
    return res.status(403).json({ error: "You can only access your own records" });
  }
  next();
}

module.exports = {
  academicStaff,
  academicStudent,
  findStaffClass,
  requireAcademicSession,
  requireOwnAcademicRecord,
  requireStaffClass,
  staffClassFilter,
};
