// Safety guard: this script creates a whole fictional demo school with random marks and attendance.
// It must never run against a real school database by accident.
if (!process.argv.includes("--demo-data")) {
  console.error("Refusing to run: this script creates a whole fictional demo school with random marks and attendance.\n" +
    "Only use it on a test/demo database, then re-run with --demo-data");
  process.exit(1);
}

const path = require("path");
const mongoose = require("mongoose");
const bcrypt = require("bcrypt");

require("dotenv").config({ path: path.join(__dirname, "../.env") });
const { getMongoUri } = require("../config/appConfig");

const School = require("../models/School");
const Class = require("../models/Class");
const Teacher = require("../models/Teacher");
const Student = require("../models/Student");
const ExamResult = require("../models/ExamResult");
const Attendance = require("../models/Attendance");

// Indian first and last names for realistic generation
const FIRST_NAMES_MALE = [
  "Aarav", "Amit", "Alok", "Dev", "Ganesh", "Kunal", "Manish", "Meghraj", "Mohit", "Naveen",
  "Piyush", "Prateek", "Rahul", "Reman", "Rohan", "Sachin", "Sandeep", "Shivam", "Siddharth", "Sumit",
  "Suraj", "Tanveer", "Tushar", "Utkarsh", "Varun", "Vikas", "Vishal", "Yash", "Aditya", "Akash",
  "Ayush", "Brijesh", "Chetan", "Deepak", "Gaurav", "Harsh", "Hemant", "Jitendra", "Kamal", "Lalit",
  "Mayank", "Nikhil", "Omkar", "Pankaj", "Rakesh", "Sanjay", "Sourabh", "Tarun", "Umesh", "Vivek"
];

const FIRST_NAMES_FEMALE = [
  "Aarti", "Ananya", "Anjali", "Bhumika", "Deepika", "Diksha", "Durgashtika", "Gayatri", "Ishita", "Janavi",
  "Khushbu", "Madhurani", "Monika", "Neha", "Nisha", "Payal", "Pooja", "Prachi", "Priya", "Rani",
  "Ritu", "Sakshi", "Sangeeta", "Shreya", "Simran", "Sonal", "Sweksha", "Tikeshwari", "Toshi", "Yamini",
  "Babita", "Champa", "Divya", "Garima", "Hema", "Jyoti", "Kavita", "Laxmi", "Meena", "Neelam",
  "Pratima", "Rekha", "Seema", "Tanvi", "Urmila", "Vandana", "Varsha", "Vinita", "Kajal", "Sheetal"
];

const LAST_NAMES = [
  "Patel", "Sahu", "Gayakward", "Verma", "Sharma", "Kumbhikar", "Kosariya", "Pandey", "Sarve", "Chelak",
  "Dahariya", "Dhimar", "Dewangan", "Yadav", "Tiwari", "Mishra", "Thakur", "Singh", "Gupta", "Joshi",
  "Baghel", "Banjare", "Bhardwaj", "Chauhan", "Choudhary", "Dubey", "Gautam", "Jaiswal", "Kashyap", "Nayak",
  "Parihar", "Rathore", "Sonkar", "Tandon", "Markam", "Netam", "Kurrey", "Mandavi", "Gond", "Sinha"
];

function getRandomItem(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

function getRandomInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

// Generate all working school days (Mon-Fri) for 2026-27 (July 2026 to March 2027)
function generateAcademicCalendar() {
  const dates = [];
  const start = new Date("2026-07-01");
  const end = new Date("2027-03-31");

  // Sample known holidays
  const holidays = new Set([
    "2026-08-15", // Independence Day
    "2026-08-28", // Raksha Bandhan
    "2026-09-04", // Janmashtami
    "2026-10-02", // Gandhi Jayanti
    "2026-10-20", // Dussehra
    "2026-11-09", // Diwali
    "2026-11-10", // Govardhan Puja
    "2026-12-25", // Christmas
    "2027-01-26", // Republic Day
    "2027-03-08", // Maha Shivratri
    "2027-03-24", // Holi
  ]);

  const cur = new Date(start);
  while (cur <= end) {
    const dayOfWeek = cur.getDay(); // 0 = Sun, 6 = Sat
    const isoString = cur.toISOString().split("T")[0];

    // School operates Mon-Fri (1-5) and not on holidays
    if (dayOfWeek >= 1 && dayOfWeek <= 5 && !holidays.has(isoString)) {
      dates.push(new Date(cur));
    }
    cur.setDate(cur.getDate() + 1);
  }

  return dates;
}

async function seedFullDemoSchool() {
  const { mongoUri } = getMongoUri();
  console.log("Connecting to MongoDB:", mongoUri);
  await mongoose.connect(mongoUri);

  console.log("=================================================");
  console.log("🏫 STARTING FULL DEMO SCHOOL SEEDING (AY 2026-27)");
  console.log("=================================================");

  const hashedPassword = await bcrypt.hash("password123", 10);

  // 1. Ensure School
  const schoolId = "SCH-DEMO-01";
  await School.findOneAndUpdate(
    { schoolId },
    {
      schoolId,
      schoolName: "Govt. Model Higher Secondary School",
      location: "Civil Lines, Raipur, Chhattisgarh",
    },
    { upsert: true, new: true }
  );
  console.log("✅ School initialized: Govt. Model Higher Secondary School (SCH-DEMO-01)");

  // 2. Define 8 Specialized Faculty Teachers
  const teachersConfig = [
    {
      teacherId: "teacher1",
      name: "Dr. Anita Deshmukh",
      phone: "+91 98261 10001",
      email: "anita.deshmukh@shikshasarthi.edu",
      classes: ["CLS-12B", "CLS-11A", "CLS-10A", "CLS-09A"],
    },
    {
      teacherId: "teacher2",
      name: "Mr. Rajesh Sharma",
      phone: "+91 98261 10002",
      email: "rajesh.sharma@shikshasarthi.edu",
      classes: ["CLS-12A", "CLS-11A", "CLS-10A", "CLS-10B"],
    },
    {
      teacherId: "teacher3",
      name: "Mrs. Sunita Verma",
      phone: "+91 98261 10003",
      email: "sunita.verma@shikshasarthi.edu",
      classes: ["CLS-12A", "CLS-12B", "CLS-11A", "CLS-11B"],
    },
    {
      teacherId: "teacher4",
      name: "Dr. Alok Joshi",
      phone: "+91 98261 10004",
      email: "alok.joshi@shikshasarthi.edu",
      classes: ["CLS-12B", "CLS-11B", "CLS-09B", "CLS-10B"],
    },
    {
      teacherId: "teacher5",
      name: "Mrs. Shaily Dwivedi",
      phone: "+91 98261 10005",
      email: "shaily.dwivedi@shikshasarthi.edu",
      classes: ["CLS-12A", "CLS-11A", "CLS-10A", "CLS-09A"],
    },
    {
      teacherId: "teacher6",
      name: "Mrs. Kiran Sahu",
      phone: "+91 98261 10006",
      email: "kiran.sahu@shikshasarthi.edu",
      classes: ["CLS-12B", "CLS-11B", "CLS-10B", "CLS-09B"],
    },
    {
      teacherId: "teacher7",
      name: "Mr. Vikram Patel",
      phone: "+91 98261 10007",
      email: "vikram.patel@shikshasarthi.edu",
      classes: ["CLS-12B", "CLS-10A", "CLS-10B", "CLS-09A", "CLS-09B"],
    },
    {
      teacherId: "teacher8",
      name: "Ms. Damini Chandrakar",
      phone: "+91 98261 10008",
      email: "damini.chandrakar@shikshasarthi.edu",
      classes: ["CLS-12B", "CLS-11B", "CLS-09B"],
    },
  ];

  for (const t of teachersConfig) {
    await Teacher.findOneAndUpdate(
      { teacherId: t.teacherId },
      {
        teacherId: t.teacherId,
        username: t.teacherId,
        name: t.name,
        phone: t.phone,
        email: t.email,
        password: hashedPassword,
        schoolId,
        classes: t.classes,
      },
      { upsert: true }
    );
  }
  console.log(`✅ 8 Teachers initialized across all subjects (password: password123)`);

  // 3. Define 8 Classes (Grades 9-12, Sections A & B)
  const classesConfig = [
    {
      classId: "CLS-09A",
      className: "9",
      section: "A",
      subject: "Science & Mathematics (IX-A)",
      teacherId: "teacher1",
      description: "Class 9 Section A - Secondary General Science & Mathematics",
      gradeLevel: "secondary",
    },
    {
      classId: "CLS-09B",
      className: "9",
      section: "B",
      subject: "Social & Languages (IX-B)",
      teacherId: "teacher4",
      description: "Class 9 Section B - Secondary Life Sciences & Social Studies",
      gradeLevel: "secondary",
    },
    {
      classId: "CLS-10A",
      className: "10",
      section: "A",
      subject: "State Board Secondary Standard (X-A)",
      teacherId: "teacher2",
      description: "Class 10 Section A - Board Matriculation Mathematics & Science",
      gradeLevel: "secondary",
    },
    {
      classId: "CLS-10B",
      className: "10",
      section: "B",
      subject: "State Board Secondary Standard (X-B)",
      teacherId: "teacher6",
      description: "Class 10 Section B - Board Matriculation Languages & Sciences",
      gradeLevel: "secondary",
    },
    {
      classId: "CLS-11A",
      className: "11",
      section: "A",
      subject: "Senior Secondary Science PCM (XI-A)",
      teacherId: "teacher2",
      description: "Class 11 Section A - Physics, Chemistry, Mathematics & CS",
      gradeLevel: "senior_pcm",
    },
    {
      classId: "CLS-11B",
      className: "11",
      section: "B",
      subject: "Senior Secondary Science PCB (XI-B)",
      teacherId: "teacher4",
      description: "Class 11 Section B - Physics, Chemistry, Biology & Healthcare",
      gradeLevel: "senior_pcb",
    },
    {
      classId: "CLS-12A",
      className: "12",
      section: "A",
      subject: "Board Final Science PCM (XII-A)",
      teacherId: "teacher2",
      description: "Class 12 Section A - Higher Secondary Board Exam PCM Stream",
      gradeLevel: "senior_pcm",
    },
    {
      classId: "CLS-12B",
      className: "12",
      section: "B",
      subject: "Science & Vocational (XII-B)",
      teacherId: "teacher1",
      description: "Class 12 Section B - Higher Secondary Board Exam PCB & Vocational Trades",
      gradeLevel: "senior_pcb",
    },
  ];

  // 4. Generate Students (100 per class = 800 total)
  const TARGET_STUDENTS_PER_CLASS = 100;
  console.log(`Generating ${TARGET_STUDENTS_PER_CLASS} students per class across 8 classes (800 total)...`);
  const studentsToInsert = [];
  const classStudentMap = {};
  const lowAttendanceRolls = new Set(["12202", "12203", "12204", "12301", "12303", "12310", "12317"]);

  // Preserve existing 28 students from XII-B if present
  const existingXiiB = await Student.find({
    $or: [{ classes: "CLS-12B" }, { studentId: /^STU-XII-/ }],
  }).lean();

  for (const c of classesConfig) {
    classStudentMap[c.classId] = [];

    // For CLS-12B, reuse existing 28 and append 72 new students to reach 100
    if (c.classId === "CLS-12B" && existingXiiB.length > 0) {
      for (const s of existingXiiB) {
        classStudentMap["CLS-12B"].push(s.studentId);
        const roll = s.username || s.studentId.replace(/\D/g, "");
        const isTruant = lowAttendanceRolls.has(roll);
        await Student.updateOne(
          { studentId: s.studentId },
          {
            $set: {
              "metadata.rollNo": roll,
              "metadata.stream": Number(roll) < 12300 ? "Maths" : "Biology",
              "metadata.vocationalTrade": Number(roll) < 12300 ? "Media & Entertainment" : "Health Care",
              "metadata.attendanceProfile": isTruant ? "truancy_risk" : "star",
            },
          }
        );
      }
      console.log(`Preserved ${existingXiiB.length} real students in CLS-12B with profiles`);
    }

    const currentCount = classStudentMap[c.classId].length;
    const needed = TARGET_STUDENTS_PER_CLASS - currentCount;

    for (let i = 1; i <= needed; i++) {
      const idx = currentCount + i;
      const isMale = Math.random() > 0.5;
      const fName = isMale ? getRandomItem(FIRST_NAMES_MALE) : getRandomItem(FIRST_NAMES_FEMALE);
      const lName = getRandomItem(LAST_NAMES);
      const studentName = `${fName} ${lName}`;
      
      const cleanClassTag = c.classId.replace("CLS-", "");
      const studentId = `STU-${cleanClassTag}-${String(idx).padStart(3, "0")}`;
      const rollNo = `${c.className}${c.section === "A" ? "1" : "2"}${String(idx).padStart(2, "0")}`;
      
      let stream = "General";
      let vocationalTrade = "";
      if (c.gradeLevel === "senior_pcm") {
        stream = "Maths";
        vocationalTrade = "Information Technology";
      } else if (c.gradeLevel === "senior_pcb") {
        stream = "Biology";
        vocationalTrade = idx % 2 === 0 ? "Health Care" : "Media & Entertainment";
      }

      // Attendance behavior profile
      // 70% star attenders (90-98%), 20% moderate (76-88%), 10% critical (<75%)
      const rand = Math.random();
      let attendanceProfile = "star";
      if (rand < 0.12) attendanceProfile = "truancy_risk"; // 12% critical
      else if (rand < 0.32) attendanceProfile = "moderate"; // 20% moderate

      const studentDoc = {
        studentId,
        username: studentId,
        name: studentName,
        phone: `+91 9${getRandomInt(100000000, 999999999)}`,
        schoolId,
        email: `${studentId.toLowerCase()}@shikshasarthi.edu`,
        password: hashedPassword,
        batch: "2026",
        class: c.className,
        classes: [c.classId],
        profilePhoto: "",
        metadata: {
          rollNo,
          stream,
          vocationalTrade,
          attendanceProfile,
        },
      };

      studentsToInsert.push(studentDoc);
      classStudentMap[c.classId].push(studentId);
    }
  }

  // Upsert all generated students
  for (const s of studentsToInsert) {
    await Student.findOneAndUpdate({ studentId: s.studentId }, s, { upsert: true });
  }
  console.log(`✅ 800 Students populated (100 in each class).`);

  // Update Class documents with their 100 students
  for (const c of classesConfig) {
    await Class.findOneAndUpdate(
      { classId: c.classId },
      {
        classId: c.classId,
        className: c.className,
        subject: c.subject,
        teacherId: c.teacherId,
        schoolId,
        description: c.description,
        students: classStudentMap[c.classId],
      },
      { upsert: true }
    );
  }
  console.log(`✅ 8 Classes saved with 50 enrolled students each.`);

  // 5. Clean up temporary empty classes and generate Academic Attendance Calendar (July 2026 to March 2027)
  await Class.deleteMany({ students: { $size: 0 } });
  const workingDays = generateAcademicCalendar();
  console.log(`Academic year contains ${workingDays.length} instructional days (Mon-Fri).`);
  console.log("Generating attendance records for all 800 students across 180+ days...");

  const allStudents = await Student.find({ schoolId }).lean();
  const attendanceDocs = [];

  for (const st of allStudents) {
    const classId = st.classes?.[0] || "CLS-12B";
    const cDoc = classesConfig.find((c) => c.classId === classId) || classesConfig[7];
    const roll = st.metadata?.rollNo || st.username || st.studentId.replace(/\D/g, "");
    let profile = st.metadata?.attendanceProfile;
    if (lowAttendanceRolls.has(roll)) {
      profile = "truancy_risk";
    }
    if (!profile) profile = "star";

    // Set attendance probabilities
    let presentProb = 0.94;
    let lateProb = 0.03;
    let absentProb = 0.03;

    if (profile === "truancy_risk") {
      presentProb = 0.62;
      lateProb = 0.08;
      absentProb = 0.28;
    } else if (profile === "moderate") {
      presentProb = 0.82;
      lateProb = 0.05;
      absentProb = 0.12;
    }

    for (const d of workingDays) {
      const dateString = d.toISOString().split("T")[0];
      const r = Math.random();
      let status = "present";
      let remarks = "";

      if (r < absentProb) {
        status = "absent";
        remarks = profile === "truancy_risk" ? "Uninformed absence" : "Leave note submitted";
      } else if (r < absentProb + lateProb) {
        status = "late";
        remarks = "Late by 15 mins";
      } else {
        status = "present";
      }

      attendanceDocs.push({
        studentId: st.studentId,
        classId,
        className: cDoc.className,
        schoolId,
        teacherId: cDoc.teacherId,
        date: d,
        dateString,
        status,
        remarks,
      });
    }
  }

  // Remove existing demo attendance to prevent duplicates and bulk insert
  console.log(`Writing ${attendanceDocs.length} attendance records in batches...`);
  await Attendance.deleteMany({ schoolId });

  const BATCH_SIZE = 5000;
  for (let i = 0; i < attendanceDocs.length; i += BATCH_SIZE) {
    const batch = attendanceDocs.slice(i, i + BATCH_SIZE);
    await Attendance.insertMany(batch, { ordered: false });
  }
  console.log(`✅ ${attendanceDocs.length} Attendance records indexed across all months.`);

  // 6. Generate Realistic Exams and Tests Across the Entire Academic Year
  console.log("Generating academic year examinations and class tests...");

  // Define subjects by grade level
  const SUBJECTS_SECONDARY = [
    { key: "hindi", name: "Hindi", maxMarks: 50, passMarks: 17, teacher: "Mrs. Kiran Sahu" },
    { key: "english", name: "English", maxMarks: 50, passMarks: 17, teacher: "Mrs. Shaily Dwivedi" },
    { key: "mathematics", name: "Mathematics", maxMarks: 50, passMarks: 17, teacher: "Mr. Rajesh Sharma" },
    { key: "science", name: "Science", maxMarks: 50, passMarks: 17, teacher: "Dr. Anita Deshmukh" },
    { key: "socialScience", name: "Social Science", maxMarks: 50, passMarks: 17, teacher: "Mr. Vikram Patel" },
  ];

  const SUBJECTS_SENIOR_PCM = [
    { key: "hindi", name: "Hindi", maxMarks: 50, passMarks: 17, teacher: "Mrs. Kiran Sahu" },
    { key: "english", name: "English", maxMarks: 50, passMarks: 17, teacher: "Mrs. Shaily Dwivedi" },
    { key: "physics", name: "Physics", maxMarks: 50, passMarks: 17, teacher: "Dr. Anita Deshmukh" },
    { key: "chemistry", name: "Chemistry", maxMarks: 50, passMarks: 17, teacher: "Mrs. Sunita Verma" },
    { key: "streamSubject", name: "Mathematics", maxMarks: 50, passMarks: 17, teacher: "Mr. Rajesh Sharma" },
    { key: "vocational", name: "Information Technology", maxMarks: 50, passMarks: 17, teacher: "Mr. Vikram Patel" },
  ];

  const SUBJECTS_SENIOR_PCB = [
    { key: "hindi", name: "Hindi", maxMarks: 50, passMarks: 17, teacher: "Mrs. Kiran Sahu" },
    { key: "vocational", name: "Media & Health Care", maxMarks: 50, passMarks: 17, teacher: "Ms. Damini Chandrakar" },
    { key: "physics", name: "Physics", maxMarks: 50, passMarks: 17, teacher: "Dr. Anita Deshmukh" },
    { key: "chemistry", name: "Chemistry", maxMarks: 50, passMarks: 17, teacher: "Mrs. Sunita Verma" },
    { key: "streamSubject", name: "Biology", maxMarks: 50, passMarks: 17, teacher: "Dr. Alok Joshi" },
    { key: "english", name: "English", maxMarks: 50, passMarks: 17, teacher: "Mrs. Shaily Dwivedi" },
  ];

  const EXAM_SCHEDULE = [
    { type: "unit_test_1", examIdSuffix: "JULY", name: "Unit Test 1 (July-26)", month: "July", maxSub: 20, isSingle: false },
    { type: "unit_test_2", examIdSuffix: "AUG", name: "Unit Test 2 (Aug-26)", month: "August", maxSub: 25, isSingle: false },
    { type: "quarterly", examIdSuffix: "QUARTERLY", name: "Quarterly Examination (Sept-26)", month: "September", maxSub: 50, isSingle: false },
    { type: "class_test", examIdSuffix: "OCT-CT", name: "Monthly Diagnostic Test (Oct-26)", month: "October", maxSub: 25, isSingle: true, singleSubKey: "physics" },
    { type: "unit_test_3", examIdSuffix: "NOV", name: "Unit Test 3 (Nov-26)", month: "November", maxSub: 20, isSingle: false },
    { type: "half_yearly", examIdSuffix: "DEC-HY", name: "Half-Yearly Examination (Dec-26)", month: "December", maxSub: 50, isSingle: false },
    { type: "class_test", examIdSuffix: "JAN-CT", name: "Lab & Conceptual Diagnostic (Jan-27)", month: "January", maxSub: 25, isSingle: true, singleSubKey: "chemistry" },
    { type: "pre_board", examIdSuffix: "FEB-PB", name: "Pre-Board / Mock Annual Exam (Feb-27)", month: "February", maxSub: 70, isSingle: false },
  ];

  // For each class, generate the academic exams
  for (const c of classesConfig) {
    const classStudents = allStudents.filter((s) => (s.classes || []).includes(c.classId));
    if (classStudents.length === 0) continue;

    const baseSubjects =
      c.gradeLevel === "secondary"
        ? SUBJECTS_SECONDARY
        : c.gradeLevel === "senior_pcm"
        ? SUBJECTS_SENIOR_PCM
        : SUBJECTS_SENIOR_PCB;

    for (const sched of EXAM_SCHEDULE) {
      const examId = `EXAM-2026-${c.classId.replace("CLS-", "")}-${sched.examIdSuffix}`;

      const isSingle = sched.isSingle;
      let singleKey = sched.singleSubKey;
      let examNameClean = sched.name;

      if (isSingle) {
        if (c.gradeLevel === "secondary") {
          if (sched.singleSubKey === "physics") {
            singleKey = "science";
            examNameClean = "Science Monthly Diagnostic Test (Oct-26)";
          } else if (sched.singleSubKey === "chemistry") {
            singleKey = "mathematics";
            examNameClean = "Mathematics Diagnostic Test (Jan-27)";
          }
        } else {
          if (sched.singleSubKey === "physics") {
            examNameClean = "Physics Monthly Diagnostic Test (Oct-26)";
          } else if (sched.singleSubKey === "chemistry") {
            examNameClean = "Chemistry Diagnostic Test (Jan-27)";
          }
        }
      }

      let subjectsForExam = isSingle
        ? [
            baseSubjects.find((s) => s.key === singleKey) ||
              baseSubjects[0],
          ]
        : baseSubjects;

      // Adjust max marks
      subjectsForExam = subjectsForExam.map((s) => ({
        ...s,
        maxMarks: sched.maxSub,
        passMarks: Math.ceil(sched.maxSub * 0.33),
      }));

      const totalMaxMarks = isSingle
        ? sched.maxSub
        : sched.maxSub * (subjectsForExam.length <= 5 ? subjectsForExam.length : 5);

      // Check if existing exam has scores to preserve (e.g. original 28 students from Excel)
      const existingExam = await ExamResult.findOne({ examId }).lean();
      const existingMap = new Map();
      if (existingExam && existingExam.studentScores && existingExam.studentScores.length > 0) {
        existingExam.studentScores.forEach((sc) => {
          if (sc.studentId) existingMap.set(sc.studentId, sc);
          if (sc.rollNo) existingMap.set(String(sc.rollNo), sc);
        });
      }

      // Generate student scores (preserving existing scores where available)
      const studentScores = classStudents.map((st, idx) => {
        const roll = st.metadata?.rollNo || `${c.className}${c.section}${idx + 1}`;
        const existingScore = existingMap.get(st.studentId) || existingMap.get(String(roll));
        if (existingScore && existingScore.marks) {
          return {
            ...existingScore,
            sNo: idx + 1,
            studentId: st.studentId,
            studentName: st.name,
            rollNo: roll,
          };
        }

        const stream = st.metadata?.stream || "General";
        const vocationalTrade = st.metadata?.vocationalTrade || "";

        // Performance correlation: Star attenders score higher on average
        const isTruant = st.metadata?.attendanceProfile === "truancy_risk";
        const isModerate = st.metadata?.attendanceProfile === "moderate";

        let scoreMultiplier = 0.72; // Star attender avg ~72%
        if (isTruant) scoreMultiplier = 0.28; // Truant avg ~28% (action needed)
        else if (isModerate) scoreMultiplier = 0.52; // Moderate avg ~52%

        const marks = {};
        for (const sub of subjectsForExam) {
          const jitter = (Math.random() - 0.5) * 0.3; // +/- 15%
          const pct = Math.max(0.1, Math.min(0.96, scoreMultiplier + jitter));
          marks[sub.key] = Math.round(sched.maxSub * pct);
        }

        let totalMarks = 0;
        if (isSingle) {
          totalMarks = marks[subjectsForExam[0].key] || 0;
        } else {
          // Top 5 subjects
          const values = Object.values(marks);
          values.sort((a, b) => b - a);
          totalMarks = values.slice(0, 5).reduce((a, b) => a + b, 0);
        }

        const percentage = totalMaxMarks > 0 ? Math.round(((totalMarks / totalMaxMarks) * 100) * 100) / 100 : 0;
        const passBenchmark = Math.ceil(sched.maxSub * 0.33);
        const passedCompulsory = subjectsForExam.every((sub) => (marks[sub.key] || 0) >= passBenchmark);
        const isPass = passedCompulsory && percentage >= 33;
        const result = isPass ? "PASS" : "FAIL";

        let division = "F";
        if (isPass) {
          if (percentage >= 60) division = "I";
          else if (percentage >= 45) division = "II";
          else if (percentage >= 33) division = "III";
        }

        return {
          sNo: idx + 1,
          studentId: st.studentId,
          rollNo: roll,
          studentName: st.name,
          stream,
          vocationalTrade,
          marks,
          totalMarks,
          percentage,
          division,
          result,
          remarks: "",
        };
      });

      // Calculate subjectwise summary
      const subjectwiseSummary = subjectsForExam.map((sub) => {
        const scores = studentScores.map((s) => s.marks[sub.key] || 0);
        const passMarks = Math.ceil(sched.maxSub * 0.33);
        const passed = scores.filter((m) => m >= passMarks).length;
        const passPercentage = scores.length > 0 ? Math.round((passed / scores.length) * 100) : 0;
        return {
          subject: sub.name,
          enrolled: scores.length,
          present: scores.length,
          passed,
          passPercentage,
          failed: scores.length - passed,
          subjectTeacher: sub.teacher || "",
        };
      });

      const totalPassed = studentScores.filter((s) => s.result === "PASS").length;
      const overallSummary = {
        enrolled: studentScores.length,
        present: studentScores.length,
        passed: totalPassed,
        passPercentage: studentScores.length > 0 ? Math.round((totalPassed / studentScores.length) * 100) : 0,
        failed: studentScores.length - totalPassed,
        actionNeeded: studentScores.length - totalPassed,
        failedInOne: studentScores.filter((s) => s.result !== "PASS").length,
        failedInTwo: 0,
      };

      await ExamResult.findOneAndUpdate(
        { examId },
        {
          examId,
          schoolId,
          classId: c.classId,
          className: c.className,
          section: c.section,
          academicYear: "2026",
          examName: `${c.className}-${c.section}: ${examNameClean}`,
          examType: sched.type,
          subjectScope: isSingle ? "single_subject" : "all_subjects",
          singleSubjectKey: isSingle ? subjectsForExam[0].key : "",
          month: sched.month,
          maxMarksPerSubject: sched.maxSub,
          totalMaxMarks,
          passPercentageThreshold: 33,
          subjects: subjectsForExam,
          studentScores,
          subjectwiseSummary,
          overallSummary,
          calculationFormula: isSingle ? "all_subjects" : "top5_board",
          status: "published",
          recordedBy: c.teacherId,
        },
        { upsert: true, new: true }
      );
    }
  }

  console.log("✅ Comprehensive examinations seeded across all 8 classes for the entire year.");
  console.log("=================================================");
  console.log("🎉 DEMO SCHOOL SEEDING COMPLETED SUCCESSFULLY!");
  console.log("=================================================");

  await mongoose.disconnect();
}

seedFullDemoSchool().catch((err) => {
  console.error("❌ Seeding failed:", err);
  process.exit(1);
});
