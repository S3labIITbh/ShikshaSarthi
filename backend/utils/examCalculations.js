// Shared marksheet calculations used by routes/examResults.js and the Excel import,
// so a sheet saved in the app is calculated exactly like an imported one.
//
// Conventions (matching the school's result sheets):
//  - A mark is absent when it is blank/null/"AB", or 0 on a row marked remarks "ABSENT".
//    Absent marks count as 0 in totals and fail the subject, but not as "present".
//  - Subject pass % = passed / enrolled; failed = enrolled - passed.
//  - CG Board XII sheet (hindi, vocational, physics, chemistry, streamSubject, english):
//    total and pass/fail use the five subjects D+E+F+G+H (English is not counted).
//  - Other sheets: <= 5 subjects -> all count; > 5 -> best five for the total, all must pass.

const BOARD_TOP5_KEYS = ["hindi", "vocational", "physics", "chemistry", "streamSubject"];

function isBoardSixSheet(subjects) {
  const keys = (subjects || []).map((s) => s.key);
  return keys.length === 6 && BOARD_TOP5_KEYS.every((k) => keys.includes(k)) && keys.includes("english");
}

/** Subjects whose marks decide PASS/FAIL. */
function passRuleKeys(subjects) {
  return isBoardSixSheet(subjects) ? BOARD_TOP5_KEYS : (subjects || []).map((s) => s.key);
}

function subjectMax(sub, defaultMax) {
  return Number(sub.maxMarks) || Number(defaultMax) || 0;
}

function subjectPassMarks(sub, defaultMax) {
  return sub.passMarks !== undefined && sub.passMarks !== null && sub.passMarks !== ""
    ? Number(sub.passMarks)
    : Math.ceil(subjectMax(sub, defaultMax) * 0.33);
}

function isAbsentToken(v) {
  return v === null || v === undefined || v === "" || (typeof v === "string" && v.trim().toUpperCase() === "AB");
}

function isAbsent(score, key) {
  const v = score.marks?.[key];
  if (isAbsentToken(v)) return true;
  return String(score.remarks || "").toUpperCase() === "ABSENT" && Number(v) === 0;
}

const markNumber = (score, key) => (isAbsent(score, key) ? 0 : Number(score.marks?.[key]) || 0);

/**
 * Returns a list of human-readable problems with entered marks (out of range,
 * not a number). Absent tokens are allowed.
 */
function validateScores(studentScores, subjects, defaultMax) {
  const errors = [];
  for (const st of studentScores || []) {
    for (const sub of subjects || []) {
      const v = st.marks?.[sub.key];
      if (isAbsentToken(v)) continue;
      const n = Number(v);
      const max = subjectMax(sub, defaultMax);
      if (!Number.isFinite(n)) {
        errors.push(`Roll ${st.rollNo}: ${sub.name} mark "${v}" is not a number`);
      } else if (n < 0 || (max > 0 && n > max)) {
        errors.push(`Roll ${st.rollNo}: ${sub.name} mark ${n} must be between 0 and ${max}`);
      }
    }
  }
  return errors;
}

function divisionFor(isPass, percentage) {
  if (!isPass) return "F";
  if (percentage >= 60) return "I";
  if (percentage >= 45) return "II";
  return "III";
}

/**
 * Recalculates one student row. exam = { subjects, maxMarksPerSubject, totalMaxMarks, subjectScope }.
 * Absent marks are stored as null.
 */
function calculateStudentScore(score, exam) {
  const subjects = exam.subjects || [];
  const marks = { ...(score.marks || {}) };
  for (const sub of subjects) {
    marks[sub.key] = isAbsent({ ...score, marks }, sub.key) ? null : Number(marks[sub.key]) || 0;
  }
  const row = { ...score, marks };

  const single = exam.subjectScope === "single_subject" || subjects.length === 1;
  let totalMarks;
  let totalMax;
  let passedSubjects;

  if (single) {
    const sub = subjects[0];
    totalMarks = sub ? markNumber(row, sub.key) : 0;
    totalMax = sub ? subjectMax(sub, exam.maxMarksPerSubject) : Number(exam.totalMaxMarks) || 0;
    passedSubjects = sub ? !isAbsent(row, sub.key) && totalMarks >= subjectPassMarks(sub, exam.maxMarksPerSubject) : false;
  } else {
    const ruleKeys = new Set(passRuleKeys(subjects));
    const ruleSubjects = subjects.filter((s) => ruleKeys.has(s.key));
    const values = ruleSubjects.map((s) => markNumber(row, s.key));
    if (isBoardSixSheet(subjects) || values.length <= 5) {
      totalMarks = values.reduce((a, b) => a + b, 0);
    } else {
      totalMarks = [...values].sort((a, b) => b - a).slice(0, 5).reduce((a, b) => a + b, 0);
    }
    totalMax = Number(exam.totalMaxMarks) || ruleSubjects.slice(0, 5).reduce((a, s) => a + subjectMax(s, exam.maxMarksPerSubject), 0);
    passedSubjects = ruleSubjects.every((s) => !isAbsent(row, s.key) && markNumber(row, s.key) >= subjectPassMarks(s, exam.maxMarksPerSubject));
  }

  const percentage = totalMax > 0 ? Math.round((totalMarks / totalMax) * 100 * 100) / 100 : 0;
  const isPass = passedSubjects && percentage >= 33;
  return { ...row, totalMarks, percentage, division: divisionFor(isPass, percentage), result: isPass ? "PASS" : "FAIL" };
}

const firstWord = (name) => String(name || "").toLowerCase().replace(/[^a-z0-9 ]/g, " ").trim().split(/\s+/)[0] || "";

/**
 * Subject-wise and overall summary. streamSubject and vocational are split by each
 * student's stream / vocationalTrade (e.g. Maths vs Biology), like the school's sheets.
 * previousSummary (optional) keeps existing row names and subject teachers.
 */
function calculateSummaries(studentScores, subjects, defaultMax, previousSummary = []) {
  const groups = [];
  for (const sub of subjects || []) {
    const splitField = sub.key === "streamSubject" ? "stream" : sub.key === "vocational" ? "vocationalTrade" : null;
    const values = splitField ? [...new Set(studentScores.map((s) => s[splitField]).filter(Boolean))] : [];
    if (splitField && values.length > 0) {
      for (const value of values) {
        groups.push({ sub, name: value, members: studentScores.filter((s) => s[splitField] === value) });
      }
    } else {
      groups.push({ sub, name: sub.name, members: studentScores });
    }
  }

  const prevByWord = new Map((previousSummary || []).map((p) => [firstWord(p.subject), p]));
  const subjectwiseSummary = groups.map(({ sub, name, members }) => {
    const pass = subjectPassMarks(sub, defaultMax);
    const enrolled = members.length;
    const present = members.filter((m) => !isAbsent(m, sub.key)).length;
    const passed = members.filter((m) => !isAbsent(m, sub.key) && markNumber(m, sub.key) >= pass).length;
    const prev = prevByWord.get(firstWord(name));
    return {
      subject: prev?.subject || name,
      enrolled,
      present,
      passed,
      passPercentage: enrolled > 0 ? Math.round((passed / enrolled) * 100) : 0,
      failed: enrolled - passed,
      subjectTeacher: prev?.subjectTeacher || sub.teacher || "",
    };
  });

  const ruleKeys = new Set(passRuleKeys(subjects));
  const ruleSubjects = (subjects || []).filter((s) => ruleKeys.has(s.key));
  let passed = 0;
  let failedInOne = 0;
  let failedInTwo = 0;
  for (const st of studentScores) {
    if (st.result === "PASS") {
      passed++;
      continue;
    }
    const failedCount = ruleSubjects.filter(
      (s) => isAbsent(st, s.key) || markNumber(st, s.key) < subjectPassMarks(s, defaultMax)
    ).length;
    if (failedCount === 1) failedInOne++;
    else if (failedCount >= 2) failedInTwo++;
  }
  const enrolled = studentScores.length;
  const overallSummary = {
    enrolled,
    present: studentScores.filter((st) => ruleSubjects.some((s) => !isAbsent(st, s.key))).length,
    passed,
    passPercentage: enrolled > 0 ? Math.round((passed / enrolled) * 100) : 0,
    failed: enrolled - passed,
    failedInOne,
    failedInTwo,
  };

  return { subjectwiseSummary, overallSummary };
}

module.exports = {
  BOARD_TOP5_KEYS,
  isBoardSixSheet,
  passRuleKeys,
  subjectMax,
  subjectPassMarks,
  isAbsent,
  isAbsentToken,
  validateScores,
  calculateStudentScore,
  calculateSummaries,
};
