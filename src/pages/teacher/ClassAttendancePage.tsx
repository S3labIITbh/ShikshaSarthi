import React, { useState, useEffect } from "react";
import { Link, useParams, useNavigate } from "react-router-dom";
import axios from "axios";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import Cookies from "js-cookie";
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  XCircle,
  Clock,
  Download,
  Users,
  Award,
  TrendingUp,
  AlertTriangle,
  FileSpreadsheet,
  Check,
  RefreshCw,
} from "lucide-react";

import { getCurrentUser, getStaffScope, classListQuery } from "@/lib/session";

const API_URL = import.meta.env.VITE_API_URL || "";

import { useLanguage } from "@/hooks/useLanguage";
import { tr } from '@/lib/tr';

interface StudentAttendanceRow {
  studentId: string;
  name: string;
  status: "present" | "absent" | "late" | "excused";
  remarks: string;
}

interface MonthlySummaryStudent {
  studentId: string;
  name: string;
  class: string;
  attendance: {
    totalDays: number;
    presentDays: number;
    percentage: number | null;
  };
  quizzes: {
    attemptsCount: number;
    averageScorePercentage: number | null;
  };
  statusIndicator: "on_track" | "low_attendance" | "needs_academic_support";
}

const ClassAttendancePage: React.FC = () => {
  const { classId: rawClassId } = useParams<{ classId: string }>();
  const classId = rawClassId || "";
  const navigate = useNavigate();
  const [noClassMessage, setNoClassMessage] = useState("");

  // Opened without a class (/teacher/attendance): go to the teacher's first class.
  useEffect(() => {
    if (rawClassId) return;
    const scope = getStaffScope();
    if (!scope) {
      navigate("/login");
      return;
    }
    axios
      .get(`${API_URL}/api/classes?${classListQuery(scope)}`)
      .then((res) => {
        const list = Array.isArray(res.data) ? res.data : [];
        if (list.length > 0) navigate(`/teacher/class/${list[0].classId}/attendance`, { replace: true });
        else setNoClassMessage("You have no classes yet. Create a class in Manage Classes first.");
      })
      .catch(() => setNoClassMessage("Could not load your classes."));
  }, [rawClassId]);

  // Tabs: 'daily' | 'monthly'
  const [activeTab, setActiveTab] = useState<"daily" | "monthly">("daily");

  // Daily marking states
  // Local calendar date (toISOString() is UTC and gives yesterday before 5:30 AM IST).
  const localNow = new Date();
  const todayStr = `${localNow.getFullYear()}-${String(localNow.getMonth() + 1).padStart(2, "0")}-${String(localNow.getDate()).padStart(2, "0")}`;
  const [selectedDate, setSelectedDate] = useState(todayStr);
  const [classInfo, setClassInfo] = useState<any>(null);
  const [studentRows, setStudentRows] = useState<StudentAttendanceRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);

  // Monthly report states
  const now = new Date();
  const [selectedYear, setSelectedYear] = useState(now.getFullYear());
  const [selectedMonth, setSelectedMonth] = useState(now.getMonth() + 1);
  const [monthlyData, setMonthlyData] = useState<any>(null);
  const [monthlyLoading, setMonthlyLoading] = useState(false);

  // Language
  const { language } = useLanguage();
  const isHindi = language === "hi";

  // 1. Fetch Class info & students roster
  useEffect(() => {
    if (!classId) return;
    setLoading(true);

    axios
      .get(`${API_URL}/classes/${classId}`)
      .then(async (res) => {
        const c = res.data;
        setClassInfo(c);

        // Fetch student roster details (c.studentDetails is already returned by /classes/:classId)
        let enrolledStudents = Array.isArray(c.studentDetails) && c.studentDetails.length > 0 ? c.studentDetails : [];
        if (!enrolledStudents.length) {
          try {
            const sRes = await axios.get(`${API_URL}/classes/${classId}/students`);
            if (Array.isArray(sRes.data)) {
              enrolledStudents = sRes.data;
            }
          } catch (_e) {
            // fallback
          }
        }

        // Check if attendance is already saved for selectedDate
        let existingMap = new Map<string, any>();
        try {
          const aRes = await axios.get(`${API_URL}/api/attendance/class/${classId}?dateString=${selectedDate}`);
          if (Array.isArray(aRes.data?.records)) {
            aRes.data.records.forEach((r: any) => existingMap.set(r.studentId, r));
          }
        } catch (_aErr) {
          console.warn("Could not fetch existing attendance records:", _aErr);
        }

        const rows: StudentAttendanceRow[] = enrolledStudents.map((st: any) => {
          const prev = existingMap.get(st.studentId);
          return {
            studentId: st.studentId,
            name: st.name || st.studentId || "Student",
            status: prev ? prev.status : "present",
            remarks: prev ? prev.remarks : "",
          };
        });

        setStudentRows(rows);
      })
      .catch((err) => {
        console.error("Failed to load class attendance:", err);
      })
      .finally(() => {
        setLoading(false);
      });
  }, [classId, selectedDate]);

  // 2. Fetch Monthly Summary when switching to monthly tab or changing month
  useEffect(() => {
    if (activeTab === "monthly" && classId) {
      setMonthlyLoading(true);
      axios
        .get(`${API_URL}/api/attendance/class/${classId}/monthly-summary?year=${selectedYear}&month=${selectedMonth}`)
        .then((res) => {
          setMonthlyData(res.data);
        })
        .catch((err) => {
          console.error("Failed to fetch monthly summary:", err);
        })
        .finally(() => {
          setMonthlyLoading(false);
        });
    }
  }, [activeTab, classId, selectedYear, selectedMonth]);

  const handleStatusChange = (studentId: string, status: "present" | "absent" | "late" | "excused") => {
    setStudentRows((prev) =>
      prev.map((r) => (r.studentId === studentId ? { ...r, status } : r))
    );
  };

  const handleMarkAll = (status: "present" | "absent") => {
    setStudentRows((prev) => prev.map((r) => ({ ...r, status })));
  };

  const handleSaveDaily = async () => {
    if (!classId) return;
    setSaving(true);
    try {
      const currentUser = getCurrentUser();
      const teacherId = currentUser?.teacherId || undefined;

      await axios.post(`${API_URL}/api/attendance/bulk`, {
        classId,
        teacherId,
        dateString: selectedDate,
        records: studentRows.map((r) => ({
          studentId: r.studentId,
          status: r.status,
          remarks: r.remarks,
        })),
      });

      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 3000);
    } catch (err: any) {
      console.error("Failed to save attendance:", err);
      const details: string[] = err?.response?.data?.details || [];
      const msg = err?.response?.data?.error;
      alert(
        isHindi
          ? "उपस्थिति सुरक्षित करने में विफल।"
          : [msg || "Failed to save attendance.", ...details.slice(0, 5)].join("\n")
      );
    } finally {
      setSaving(false);
    }
  };

  // Export to CSV for Teachers and DO office
  const handleExportCSV = () => {
    if (!monthlyData?.students) return;

    const headers = ["Student ID", "Student Name", "Class", "Total Days", "Present Days", "Attendance %", "Monthly Tests", "Average Quiz Score %", "Status"];
    const rows = monthlyData.students.map((s: MonthlySummaryStudent) => [
      `"${s.studentId}"`,
      `"${s.name}"`,
      `"${s.class}"`,
      s.attendance.totalDays,
      s.attendance.presentDays,
      s.attendance.percentage !== null ? `${s.attendance.percentage}%` : "N/A",
      s.quizzes.attemptsCount,
      s.quizzes.averageScorePercentage !== null ? `${s.quizzes.averageScorePercentage}%` : "N/A",
      `"${s.statusIndicator}"`,
    ]);

    const csvContent = "data:text/csv;charset=utf-8," + [headers.join(","), ...rows.map((e: any[]) => e.join(","))].join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `Monthly_Report_${classInfo?.className || "Class"}_${selectedYear}_${selectedMonth}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const presentCount = studentRows.filter((r) => r.status === "present" || r.status === "late").length;
  const absentCount = studentRows.filter((r) => r.status === "absent").length;

  return (
    <div className="glass-page-bg flex flex-col min-h-screen">
      <Header />
      {noClassMessage && (
        <div className="edu-container py-10 text-center text-slate-600">{noClassMessage}</div>
      )}

      <main className="flex-1 py-6 md:py-10">
        <div className="edu-container max-w-6xl">
          {/* Top Bar */}
          <div className="mb-6 flex items-center justify-between">
            <Link
              to="/teacher/manage-classes"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-gray-600 hover:text-edu-blue transition-colors"
            >
              <ArrowLeft className="h-4 w-4" />
              {isHindi ? "कक्षा प्रबंधन पर वापस जाएं" : "Back to Classes"}
            </Link>
            <Badge className="bg-edu-blue text-white">
              {classInfo ? `Class ${classInfo.className} • ${classInfo.subject}` : tr("Class Attendance")}
            </Badge>
          </div>

          {/* Header Banner */}
          <div className="rounded-2xl bg-gradient-to-r from-blue-900 via-indigo-900 to-purple-900 text-white p-6 sm:p-8 shadow-xl mb-8">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div>
                <span className="text-xs font-semibold text-blue-200 uppercase tracking-wider">
                  {isHindi ? "दैनिक उपस्थिति एवं मासिक प्रगति ट्रैकर" : "Daily Attendance & Monthly Progress"}
                </span>
                <h1 className="text-2xl sm:text-3xl font-extrabold mt-1">
                  {tr("Class ")}{classInfo?.className} ({classInfo?.subject})
                </h1>
                <p className="text-xs sm:text-sm text-blue-100 mt-1 max-w-2xl">
                  {isHindi
                    ? "शिक्षकों एवं जिला शिक्षा अधिकारी (DO) कार्यालय हेतु उपस्थिति रिकॉर्ड, टेस्ट अंक व मासिक प्रगति ट्रैकिंग।"
                    : "Track daily presence, test score progression, and monthly reports requested by school teachers & the DO office."}
                </p>
              </div>

              {/* View Switcher Tabs */}
              <div className="flex items-center rounded-xl bg-white/10 p-1 border border-white/20 shrink-0">
                <button
                  type="button"
                  onClick={() => setActiveTab("daily")}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all ${
                    activeTab === "daily" ? "bg-white text-gray-900 shadow-md" : "text-blue-100 hover:text-white"
                  }`}
                >
                  {isHindi ? "दैनिक अंकन" : "Daily Attendance"}
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab("monthly")}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all ${
                    activeTab === "monthly" ? "bg-white text-gray-900 shadow-md" : "text-blue-100 hover:text-white"
                  }`}
                >
                  {isHindi ? "मासिक प्रगति रिपोर्ट" : "Monthly Progress"}
                </button>
              </div>
            </div>
          </div>

          {saveSuccess && (
            <div className="mb-6 rounded-xl bg-emerald-50 border border-emerald-200 p-4 text-emerald-800 flex items-center gap-2">
              <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0" />
              <span className="font-semibold text-sm">
                {isHindi ? "उपस्थिति सफलतापूर्वक दर्ज कर ली गई!" : "Attendance successfully recorded!"}
              </span>
            </div>
          )}

          {/* TAB 1: DAILY ATTENDANCE MARKING */}
          {activeTab === "daily" && (
            <div className="space-y-6">
              {/* Daily Control Bar */}
              <div className="rounded-2xl bg-white p-4 sm:p-5 border border-gray-200 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-4">
                <div className="flex items-center gap-3 w-full sm:w-auto">
                  <div className="flex items-center gap-2">
                    <Calendar className="h-4 w-4 text-blue-600" />
                    <span className="text-xs font-semibold text-gray-700">
                      {isHindi ? "दिनांक चुनें:" : "Select Date:"}
                    </span>
                  </div>
                  <input
                    type="date"
                    value={selectedDate}
                    max={todayStr}
                    onChange={(e) => setSelectedDate(e.target.value)}
                    className="px-3 py-1.5 rounded-lg border border-gray-300 text-xs sm:text-sm font-medium focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                {/* Quick actions & stats */}
                <div className="flex items-center justify-between sm:justify-end gap-3 w-full sm:w-auto">
                  <div className="flex items-center gap-2 text-xs font-bold">
                    <span className="text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-md">
                      {presentCount} {isHindi ? "उपस्थित" : "Present"}
                    </span>
                    <span className="text-red-700 bg-red-50 border border-red-200 px-2.5 py-1 rounded-md">
                      {absentCount} {isHindi ? "अनुपस्थित" : "Absent"}
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleMarkAll("present")}
                      className="text-xs"
                    >
                      {isHindi ? "सभी उपस्थित" : "All Present"}
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleMarkAll("absent")}
                      className="text-xs text-red-600 hover:text-red-700"
                    >
                      {isHindi ? "सभी अनुपस्थित" : "All Absent"}
                    </Button>
                  </div>
                </div>
              </div>

              {/* Students Daily Marking Table */}
              <Card className="glass-card border-0 ring-1 ring-gray-200 shadow-md overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs sm:text-sm">
                    <thead>
                      <tr className="bg-gray-50/90 border-b border-gray-200 text-gray-600 uppercase text-[11px] font-bold">
                        <th className="py-3.5 px-4">{isHindi ? "विद्यार्थी" : "Student"}</th>
                        <th className="py-3.5 px-4 text-center">{isHindi ? "स्थिति" : "Status"}</th>
                        <th className="py-3.5 px-4">{isHindi ? "टिप्पणी" : "Remarks"}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100 bg-white">
                      {studentRows.map((row) => (
                        <tr key={row.studentId} className="hover:bg-blue-50/40 transition-colors">
                          <td className="py-3 px-4">
                            <div className="font-bold text-gray-900">{row.name}</div>
                            <div className="text-[11px] text-gray-500">{tr("ID: ")}{row.studentId}</div>
                          </td>
                          <td className="py-3 px-4">
                            <div className="flex items-center justify-center gap-1.5">
                              {/* Present Button */}
                              <button
                                type="button"
                                onClick={() => handleStatusChange(row.studentId, "present")}
                                className={`px-2.5 py-1 rounded-lg font-semibold text-xs transition-all ${
                                  row.status === "present"
                                    ? "bg-emerald-600 text-white shadow-sm ring-2 ring-emerald-300"
                                    : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                                }`}
                              >
                                {isHindi ? "उपस्थित (P)" : "Present"}
                              </button>

                              {/* Absent Button */}
                              <button
                                type="button"
                                onClick={() => handleStatusChange(row.studentId, "absent")}
                                className={`px-2.5 py-1 rounded-lg font-semibold text-xs transition-all ${
                                  row.status === "absent"
                                    ? "bg-red-600 text-white shadow-sm ring-2 ring-red-300"
                                    : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                                }`}
                              >
                                {isHindi ? "अनुपस्थित (A)" : "Absent"}
                              </button>

                              {/* Late Button */}
                              <button
                                type="button"
                                onClick={() => handleStatusChange(row.studentId, "late")}
                                className={`px-2.5 py-1 rounded-lg font-semibold text-xs transition-all ${
                                  row.status === "late"
                                    ? "bg-amber-500 text-white shadow-sm ring-2 ring-amber-300"
                                    : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                                }`}
                              >
                                {isHindi ? "देरी (L)" : "Late"}
                              </button>
                            </div>
                          </td>
                          <td className="py-3 px-4">
                            <input
                              type="text"
                              value={row.remarks}
                              placeholder={isHindi ? "वैकल्पिक टिप्पणी..." : "Optional remarks..."}
                              onChange={(e) => {
                                const val = e.target.value;
                                setStudentRows((prev) =>
                                  prev.map((r) =>
                                    r.studentId === row.studentId ? { ...r, remarks: val } : r
                                  )
                                );
                              }}
                              className="w-full text-xs py-1 px-2.5 rounded-lg border border-gray-200 focus:outline-none focus:ring-1 focus:ring-blue-500"
                            />
                          </td>
                        </tr>
                      ))}

                      {studentRows.length === 0 && !loading && (
                        <tr>
                          <td colSpan={3} className="py-8 text-center text-gray-400">
                            {isHindi ? "इस कक्षा में कोई विद्यार्थी नामांकित नहीं है।" : "No students enrolled in this class."}
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>

                <div className="p-4 bg-gray-50 border-t border-gray-200 flex items-center justify-between">
                  <span className="text-xs text-gray-500">
                    {isHindi ? `${studentRows.length} विद्यार्थियों की सूची` : `Total ${studentRows.length} students`}
                  </span>
                  <Button
                    onClick={handleSaveDaily}
                    disabled={saving || studentRows.length === 0}
                    className="bg-blue-600 hover:bg-blue-700 text-white px-6 font-bold flex items-center gap-1.5"
                  >
                    {saving ? (
                      <span>{isHindi ? "सुरक्षित हो रहा है..." : "Saving..."}</span>
                    ) : (
                      <>
                        <Check className="h-4 w-4" />
                        <span>{isHindi ? "उपस्थिति सुरक्षित करें" : "Save Attendance"}</span>
                      </>
                    )}
                  </Button>
                </div>
              </Card>
            </div>
          )}

          {/* TAB 2: MONTHLY SUMMARY & DO OFFICE REPORT */}
          {activeTab === "monthly" && (
            <div className="space-y-6">
              {/* Monthly Filter Bar */}
              <div className="rounded-2xl bg-white p-4 sm:p-5 border border-gray-200 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="flex items-center gap-2 text-xs font-semibold text-gray-700">
                    <Calendar className="h-4 w-4 text-indigo-600" />
                    <span>{isHindi ? "माह व वर्ष:" : "Month & Year:"}</span>
                  </div>

                  <select
                    value={selectedMonth}
                    onChange={(e) => setSelectedMonth(Number(e.target.value))}
                    className="px-3 py-1.5 rounded-lg border border-gray-300 text-xs sm:text-sm font-medium focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  >
                    {[
                      { m: 1, name: "January / जनवरी" },
                      { m: 2, name: "February / फ़रवरी" },
                      { m: 3, name: "March / मार्च" },
                      { m: 4, name: "April / अप्रैल" },
                      { m: 5, name: "May / मई" },
                      { m: 6, name: "June / जून" },
                      { m: 7, name: "July / जुलाई" },
                      { m: 8, name: "August / अगस्त" },
                      { m: 9, name: "September / सितंबर" },
                      { m: 10, name: "October / अक्टूबर" },
                      { m: 11, name: "November / नवंबर" },
                      { m: 12, name: "December / दिसंबर" },
                    ].map((item) => (
                      <option key={item.m} value={item.m}>
                        {item.name}
                      </option>
                    ))}
                  </select>

                  <select
                    value={selectedYear}
                    onChange={(e) => setSelectedYear(Number(e.target.value))}
                    className="px-3 py-1.5 rounded-lg border border-gray-300 text-xs sm:text-sm font-medium focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  >
                    {[2025, 2026, 2027].map((yr) => (
                      <option key={yr} value={yr}>
                        {yr}
                      </option>
                    ))}
                  </select>
                </div>

                {/* CSV Download Button */}
                <Button
                  onClick={handleExportCSV}
                  disabled={!monthlyData?.students || monthlyData.students.length === 0}
                  className="bg-emerald-600 hover:bg-emerald-700 text-white flex items-center gap-2 text-xs"
                >
                  <Download className="h-4 w-4" />
                  <span>{isHindi ? "DO रिपोर्ट एक्सेल/CSV डाउनलोड करें" : "Download DO Office Report (.CSV)"}</span>
                </Button>
              </div>

              {/* Class KPI Metric Cards */}
              {monthlyData && (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <Card className="glass-card border-0 ring-1 ring-blue-100 shadow-sm p-4">
                    <span className="text-xs font-semibold text-gray-500 block">
                      {isHindi ? "नामांकित विद्यार्थी" : "Enrolled Students"}
                    </span>
                    <div className="text-2xl font-extrabold text-gray-900 mt-1 flex items-center gap-2">
                      <Users className="h-6 w-6 text-blue-600" />
                      {monthlyData.classMetrics.totalEnrolled}
                    </div>
                  </Card>

                  <Card className="glass-card border-0 ring-1 ring-emerald-100 shadow-sm p-4">
                    <span className="text-xs font-semibold text-gray-500 block">
                      {isHindi ? "मासिक औसत उपस्थिति दर" : "Class Monthly Attendance Rate"}
                    </span>
                    <div className="text-2xl font-extrabold text-emerald-700 mt-1 flex items-center gap-2">
                      <TrendingUp className="h-6 w-6 text-emerald-600" />
                      {monthlyData.classMetrics.averageAttendancePercentage}%
                    </div>
                  </Card>

                  <Card className="glass-card border-0 ring-1 ring-purple-100 shadow-sm p-4">
                    <span className="text-xs font-semibold text-gray-500 block">
                      {isHindi ? "मासिक क्विज़ औसत अंक" : "Class Monthly Quiz Average"}
                    </span>
                    <div className="text-2xl font-extrabold text-purple-700 mt-1 flex items-center gap-2">
                      <Award className="h-6 w-6 text-purple-600" />
                      {monthlyData.classMetrics.averageQuizScorePercentage}%
                    </div>
                  </Card>
                </div>
              )}

              {/* Master Progress Table */}
              <Card className="glass-card border-0 ring-1 ring-gray-200 shadow-md overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs sm:text-sm">
                    <thead>
                      <tr className="bg-gray-50/90 border-b border-gray-200 text-gray-600 uppercase text-[11px] font-bold">
                        <th className="py-3.5 px-4">{isHindi ? "विद्यार्थी" : "Student"}</th>
                        <th className="py-3.5 px-4 text-center">{isHindi ? "मासिक उपस्थिति" : "Monthly Attendance"}</th>
                        <th className="py-3.5 px-4 text-center">{isHindi ? "क्विज़ टेस्ट औसत अंक" : "Monthly Quiz Avg"}</th>
                        <th className="py-3.5 px-4 text-center">{isHindi ? "प्रगति स्थिति" : "Status Indicator"}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100 bg-white">
                      {monthlyData?.students?.map((s: MonthlySummaryStudent) => {
                        const aPercent = s.attendance.percentage;
                        const qScore = s.quizzes.averageScorePercentage;

                        return (
                          <tr key={s.studentId} className="hover:bg-gray-50/70 transition-colors">
                            <td className="py-3 px-4">
                              <div className="font-bold text-gray-900">{s.name}</div>
                              <div className="text-[11px] text-gray-500">{tr("ID: ")}{s.studentId}</div>
                            </td>
                            <td className="py-3 px-4 text-center">
                              {aPercent !== null ? (
                                <div>
                                  <Badge
                                    className={`text-xs font-bold ${
                                      aPercent >= 75
                                        ? "bg-emerald-100 text-emerald-800 border-emerald-200"
                                        : "bg-red-100 text-red-800 border-red-200"
                                    }`}
                                  >
                                    {aPercent}%
                                  </Badge>
                                  <div className="text-[10px] text-gray-400 mt-0.5">
                                    {s.attendance.presentDays}/{s.attendance.totalDays} {isHindi ? "दिन" : "days"}
                                  </div>
                                </div>
                              ) : (
                                <span className="text-gray-400 text-xs">N/A</span>
                              )}
                            </td>
                            <td className="py-3 px-4 text-center">
                              {qScore !== null ? (
                                <div>
                                  <Badge
                                    className={`text-xs font-bold ${
                                      qScore >= 60
                                        ? "bg-purple-100 text-purple-800 border-purple-200"
                                        : "bg-amber-100 text-amber-800 border-amber-200"
                                    }`}
                                  >
                                    {qScore}%
                                  </Badge>
                                  <div className="text-[10px] text-gray-400 mt-0.5">
                                    {s.quizzes.attemptsCount} {isHindi ? "क्विज़" : "quizzes"}
                                  </div>
                                </div>
                              ) : (
                                <span className="text-gray-400 text-xs">
                                  {isHindi ? "कोई टेस्ट नहीं" : "No tests"}
                                </span>
                              )}
                            </td>
                            <td className="py-3 px-4 text-center">
                              {s.statusIndicator === "on_track" && (
                                <Badge className="bg-emerald-600 text-white text-[11px]">
                                  {isHindi ? "संतोषजनक (On-track)" : "On-Track"}
                                </Badge>
                              )}
                              {s.statusIndicator === "low_attendance" && (
                                <Badge className="bg-red-600 text-white text-[11px] flex items-center gap-1 mx-auto w-fit">
                                  <AlertTriangle className="h-3 w-3" />
                                  {isHindi ? "कम उपस्थिति (<75%)" : "Low Attendance"}
                                </Badge>
                              )}
                              {s.statusIndicator === "needs_academic_support" && (
                                <Badge className="bg-amber-600 text-white text-[11px] mx-auto w-fit">
                                  {isHindi ? "अतिरिक्त ध्यान आवश्यक" : "Needs Support"}
                                </Badge>
                              )}
                            </td>
                          </tr>
                        );
                      })}

                      {(!monthlyData?.students || monthlyData.students.length === 0) && (
                        <tr>
                          <td colSpan={4} className="py-8 text-center text-gray-400">
                            {isHindi ? "इस माह के लिए कोई रिकॉर्ड उपलब्ध नहीं है।" : "No monthly data available."}
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </Card>
            </div>
          )}
        </div>
      </main>

      <Footer />
    </div>
  );
};

export default ClassAttendancePage;
