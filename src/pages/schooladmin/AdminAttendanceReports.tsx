import React, { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import axios from "axios";
import { getStaffScope, getCurrentUser } from "@/lib/session";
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
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  ArrowLeft,
  Calendar,
  Download,
  Users,
  Award,
  TrendingUp,
  AlertTriangle,
  FileSpreadsheet,
  Printer,
  Compass,
  Search,
  CheckCircle2,
  Clock,
  Building,
} from "lucide-react";
import { tr } from '@/lib/tr';
import { useLanguage } from '@/hooks/useLanguage';

const API_URL = import.meta.env.VITE_API_URL || "";

interface StudentSummaryItem {
  studentId: string;
  name: string;
  class: string;
  batch?: string;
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
  counsellingStatus?: "complete" | "in_progress" | "not_started";
}

const AdminAttendanceReports: React.FC = () => {
  useLanguage(); // re-render tr() text when the language is switched
  const navigate = useNavigate();
  const now = new Date();

  // Filter states
  const [selectedYear, setSelectedYear] = useState<number>(now.getFullYear());
  const [selectedMonth, setSelectedMonth] = useState<number>(now.getMonth() + 1);
  const [classesList, setClassesList] = useState<any[]>([]);
  const [selectedClassId, setSelectedClassId] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState<string>("");

  // Data states
  const [loading, setLoading] = useState<boolean>(true);
  const [studentsData, setStudentsData] = useState<StudentSummaryItem[]>([]);
  const [schoolInfo, setSchoolInfo] = useState<any>({
    schoolId: "",
    schoolName: "Government Model Higher Secondary School",
  });

  // Language toggle
  const [language, setLanguage] = useState(
    () => localStorage.getItem("appLanguage") || "hi"
  );
  const isHindi = language === "hi";

  useEffect(() => {
    const handleLanguageChange = (event: Event) => {
      const detail = (event as CustomEvent).detail;
      setLanguage(detail?.language || localStorage.getItem("appLanguage") || "hi");
    };
    window.addEventListener("appLanguageChanged", handleLanguageChange);
    return () => window.removeEventListener("appLanguageChanged", handleLanguageChange);
  }, []);

  // Fetch classes and school admin info
  useEffect(() => {
    // Admin reports are always scoped to the signed-in admin's school.
    const scope = getStaffScope();
    const currentUser = getCurrentUser() || {};
    if (!scope?.schoolId) {
      navigate("/login");
      return;
    }

    axios
      .get(`${API_URL}/api/classes?schoolId=${encodeURIComponent(scope.schoolId)}`)
      .then((res) => {
        const list = Array.isArray(res.data) ? res.data : [];
        setClassesList(list);
        if (list.length > 0 && selectedClassId === "all") {
          setSelectedClassId(list[0].classId || list[0]._id);
        }
      })
      .catch((err) => {
        console.warn("Could not fetch classes:", err);
      });

    setSchoolInfo({ schoolId: scope.schoolId, schoolName: "" });
    if (currentUser.username) {
      axios
        .get(`${API_URL}/schooladmin/${encodeURIComponent(currentUser.username)}/stats`)
        .then((res) => {
          if (res.data?.schoolName) {
            setSchoolInfo({ schoolId: scope.schoolId!, schoolName: res.data.schoolName });
          }
        })
        .catch(() => {});
    }
  }, []);

  // Fetch Attendance & Monthly Summary Data
  useEffect(() => {
    if (!selectedClassId || selectedClassId === "all") {
      setLoading(false);
      return;
    }

    setLoading(true);
    axios
      .get(
        `${API_URL}/api/attendance/class/${selectedClassId}/monthly-summary?year=${selectedYear}&month=${selectedMonth}`
      )
      .then((res) => {
        const students = res.data?.students || [];
        setStudentsData(students);
      })
      .catch((err) => {
        console.error("Error fetching class monthly summary:", err);
        setStudentsData([]);
      })
      .finally(() => {
        setLoading(false);
      });
  }, [selectedClassId, selectedYear, selectedMonth]);

  // Aggregate stats
  const totalStudents = studentsData.length;
  const validAttendance = studentsData.filter(
    (s) => s.attendance?.percentage !== null && s.attendance?.percentage !== undefined
  );
  const avgAttendance =
    validAttendance.length > 0
      ? Math.round(
          validAttendance.reduce((acc, s) => acc + (s.attendance.percentage || 0), 0) /
            validAttendance.length
        )
      : null;

  const validQuizzes = studentsData.filter(
    (s) => s.quizzes?.averageScorePercentage !== null && s.quizzes?.averageScorePercentage !== undefined
  );
  const avgQuizScore =
    validQuizzes.length > 0
      ? Math.round(
          validQuizzes.reduce((acc, s) => acc + (s.quizzes.averageScorePercentage || 0), 0) /
            validQuizzes.length
        )
      : null;

  const atRiskCount = studentsData.filter(
    (s) =>
      s.statusIndicator === "low_attendance" ||
      s.statusIndicator === "needs_academic_support" ||
      (s.attendance?.percentage !== null && (s.attendance?.percentage || 0) < 75)
  ).length;

  // Filtered list by search
  const filteredStudents = studentsData.filter((s) => {
    if (!searchQuery) return true;
    const q = searchQuery.toLowerCase();
    return (
      s.name?.toLowerCase().includes(q) ||
      s.studentId?.toLowerCase().includes(q)
    );
  });

  // Export CSV for DO Office
  const exportDOOfficeCSV = () => {
    if (studentsData.length === 0) return;

    const selectedClassName =
      classesList.find((c) => (c.classId || c._id) === selectedClassId)?.className ||
      selectedClassId;

    const monthNames = [
      "January",
      "February",
      "March",
      "April",
      "May",
      "June",
      "July",
      "August",
      "September",
      "October",
      "November",
      "December",
    ];
    const monthName = monthNames[selectedMonth - 1];

    let csvContent = `DISTRICT EDUCATION OFFICE (DO) - MONTHLY STUDENT PROGRESS DOSSIER\n`;
    csvContent += `School: ${schoolInfo.schoolName} (ID: ${schoolInfo.schoolId})\n`;
    csvContent += `Class / Section: Class ${selectedClassName}\n`;
    csvContent += `Reporting Period: ${monthName} ${selectedYear}\n`;
    csvContent += `Generated On: ${new Date().toLocaleDateString()} ${new Date().toLocaleTimeString()}\n\n`;

    csvContent += `S.No.,Student ID,Student Name,Class,Days Present,Total Class Days,Attendance Rate (%),Quizzes Taken,Avg Quiz Score (%),Monitoring Status\n`;

    studentsData.forEach((s, idx) => {
      const attRate =
        s.attendance.percentage !== null ? `${s.attendance.percentage}%` : "N/A";
      const quizAvg =
        s.quizzes.averageScorePercentage !== null
          ? `${s.quizzes.averageScorePercentage}%`
          : "N/A";

      let statusLabel = "On Track";
      if (s.statusIndicator === "low_attendance") statusLabel = "ALERT: Low Attendance (<75%)";
      if (s.statusIndicator === "needs_academic_support")
        statusLabel = "ALERT: Needs Academic Support";

      csvContent += `${idx + 1},"${s.studentId}","${s.name}","Class ${s.class}",${s.attendance.presentDays},${s.attendance.totalDays},"${attRate}",${s.quizzes.attemptsCount},"${quizAvg}","${statusLabel}"\n`;
    });

    csvContent += `\nSUMMARY STATISTICS:\n`;
    csvContent += `Total Enrolled Students: ${totalStudents}\n`;
    csvContent += `Class Attendance Average: ${avgAttendance !== null ? avgAttendance + "%" : "N/A"}\n`;
    csvContent += `Monthly Quiz Average: ${avgQuizScore !== null ? avgQuizScore + "%" : "N/A"}\n`;
    csvContent += `Students At Risk / Requiring Follow-up: ${atRiskCount}\n\n`;
    csvContent += `Class Teacher Signature: __________________     Principal / Headmaster Signature: __________________\n`;

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute(
      "download",
      `DO_Report_Class_${selectedClassName}_${monthName}_${selectedYear}.csv`
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="flex flex-col min-h-screen glass-page-bg">
      <Header />

      <main className="flex-1 py-6 md:py-8">
        <div className="edu-container max-w-7xl mx-auto px-4">
          {/* Header & Back Button */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
            <div className="flex items-center gap-3">
              <Link to="/schooladmin">
                <Button variant="ghost" size="sm" className="gap-2">
                  <ArrowLeft className="h-4 w-4" />
                  {isHindi ? "डैशबोर्ड पर वापस जाएं" : "Back to Dashboard"}
                </Button>
              </Link>
              <div>
                <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight flex items-center gap-2">
                  <Building className="h-7 w-7 text-edu-blue" />
                  {isHindi
                    ? "मासिक उपस्थिति एवं छात्र प्रगति रिपोर्ट (DO कार्यालय)"
                    : "Monthly Attendance & Progress Dossier (DO Office)"}
                </h1>
                <p className="text-sm text-slate-600 mt-0.5">
                  {schoolInfo.schoolName} | {isHindi ? "स्कूल आईडी" : "School ID"}:{" "}
                  <span className="font-semibold text-slate-800">{schoolInfo.schoolId}</span>
                </p>
              </div>
            </div>

            {/* Actions: CSV Export and Print */}
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={handlePrint}
                className="gap-2 border-slate-300"
              >
                <Printer className="h-4 w-4 text-slate-600" />
                {isHindi ? "प्रिंट रिपोर्ट" : "Print Report"}
              </Button>
              <Button
                size="sm"
                onClick={exportDOOfficeCSV}
                disabled={studentsData.length === 0}
                className="gap-2 bg-emerald-600 hover:bg-emerald-700 text-white font-medium shadow-sm"
              >
                <FileSpreadsheet className="h-4 w-4" />
                {isHindi ? "DO कार्यालय CSV डाउनलोड करें" : "Download DO Office CSV"}
              </Button>
            </div>
          </div>

          {/* Controls: Class Selector, Year, Month */}
          <Card className="glass-card mb-6 border-slate-200/80 shadow-sm">
            <CardContent className="pt-5 pb-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-end">
                {/* Class selector */}
                <div>
                  <label className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5 block">
                    {isHindi ? "कक्षा का चयन करें" : "Select Class"}
                  </label>
                  <Select value={selectedClassId} onValueChange={setSelectedClassId}>
                    <SelectTrigger className="bg-white/80 border-slate-300">
                      <SelectValue placeholder={tr("Choose Class")} />
                    </SelectTrigger>
                    <SelectContent>
                      {classesList.map((c) => (
                        <SelectItem key={c.classId || c._id} value={c.classId || c._id}>
                          {tr("Class ")}{c.className} - {c.subject || tr("All Subjects")} (
                          {c.students?.length || 0} {isHindi ? "छात्र" : "students"})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {/* Month selector */}
                <div>
                  <label className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5 block">
                    {isHindi ? "माह" : "Month"}
                  </label>
                  <Select
                    value={String(selectedMonth)}
                    onValueChange={(val) => setSelectedMonth(Number(val))}
                  >
                    <SelectTrigger className="bg-white/80 border-slate-300">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="1">January / जनवरी</SelectItem>
                      <SelectItem value="2">February / फरवरी</SelectItem>
                      <SelectItem value="3">March / मार्च</SelectItem>
                      <SelectItem value="4">April / अप्रैल</SelectItem>
                      <SelectItem value="5">May / मई</SelectItem>
                      <SelectItem value="6">June / जून</SelectItem>
                      <SelectItem value="7">July / जुलाई</SelectItem>
                      <SelectItem value="8">August / अगस्त</SelectItem>
                      <SelectItem value="9">September / सितंबर</SelectItem>
                      <SelectItem value="10">October / अक्टूबर (2026)</SelectItem>
                      <SelectItem value="11">November / नवंबर</SelectItem>
                      <SelectItem value="12">December / दिसंबर</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {/* Year selector */}
                <div>
                  <label className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5 block">
                    {isHindi ? "वर्ष" : "Year"}
                  </label>
                  <Select
                    value={String(selectedYear)}
                    onValueChange={(val) => setSelectedYear(Number(val))}
                  >
                    <SelectTrigger className="bg-white/80 border-slate-300">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="2025">2025</SelectItem>
                      <SelectItem value="2026">{tr("2026 (Demo Cohort)")}</SelectItem>
                      <SelectItem value="2027">2027</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {/* Search query */}
                <div>
                  <label className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5 block">
                    {isHindi ? "छात्र खोजें" : "Search Student"}
                  </label>
                  <div className="relative">
                    <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-slate-400" />
                    <Input
                      placeholder={isHindi ? "नाम या छात्र आईडी द्वारा खोजें..." : "Search name or ID..."}
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="pl-9 bg-white/80 border-slate-300 text-sm"
                    />
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Metric KPI Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
            <Card className="glass-card border-slate-200">
              <CardContent className="p-5 flex items-center justify-between">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    {isHindi ? "कुल पंजीकृत छात्र" : "Total Students"}
                  </p>
                  <h3 className="text-2xl font-bold text-slate-900 mt-1">{totalStudents}</h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {isHindi ? "कक्षा में सक्रिय छात्र" : "Monitored in this class"}
                  </p>
                </div>
                <div className="h-12 w-12 rounded-xl bg-blue-100 flex items-center justify-center text-edu-blue">
                  <Users className="h-6 w-6" />
                </div>
              </CardContent>
            </Card>

            <Card className="glass-card border-slate-200">
              <CardContent className="p-5 flex items-center justify-between">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    {isHindi ? "औसत मासिक उपस्थिति" : "Monthly Attendance"}
                  </p>
                  <h3
                    className={`text-2xl font-bold mt-1 ${
                      avgAttendance && avgAttendance >= 75 ? "text-emerald-600" : "text-amber-600"
                    }`}
                  >
                    {avgAttendance !== null ? `${avgAttendance}%` : "N/A"}
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {isHindi ? "लक्ष्य: 75% न्यूनतम उपस्थिति" : "Target: 75% minimum"}
                  </p>
                </div>
                <div
                  className={`h-12 w-12 rounded-xl flex items-center justify-center ${
                    avgAttendance && avgAttendance >= 75
                      ? "bg-emerald-100 text-emerald-700"
                      : "bg-amber-100 text-amber-700"
                  }`}
                >
                  <Calendar className="h-6 w-6" />
                </div>
              </CardContent>
            </Card>

            <Card className="glass-card border-slate-200">
              <CardContent className="p-5 flex items-center justify-between">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    {isHindi ? "औसत क्विज़ प्राप्तांक" : "Average Quiz Marks"}
                  </p>
                  <h3 className="text-2xl font-bold text-indigo-600 mt-1">
                    {avgQuizScore !== null ? `${avgQuizScore}%` : "N/A"}
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {isHindi ? "मासिक मूल्यांकन प्रदर्शन" : "Monthly score trajectory"}
                  </p>
                </div>
                <div className="h-12 w-12 rounded-xl bg-indigo-100 flex items-center justify-center text-indigo-700">
                  <TrendingUp className="h-6 w-6" />
                </div>
              </CardContent>
            </Card>

            <Card className="glass-card border-slate-200">
              <CardContent className="p-5 flex items-center justify-between">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    {isHindi ? "विशेष ध्यान आवश्यक" : "Attention Required"}
                  </p>
                  <h3
                    className={`text-2xl font-bold mt-1 ${
                      atRiskCount > 0 ? "text-red-600" : "text-emerald-600"
                    }`}
                  >
                    {atRiskCount} {isHindi ? "छात्र" : "Students"}
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {isHindi ? "<75% उपस्थिति या कम अंक" : "<75% attendance or low score"}
                  </p>
                </div>
                <div
                  className={`h-12 w-12 rounded-xl flex items-center justify-center ${
                    atRiskCount > 0 ? "bg-red-100 text-red-600" : "bg-emerald-100 text-emerald-700"
                  }`}
                >
                  <AlertTriangle className="h-6 w-6" />
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Detailed Student Records Table */}
          <Card className="glass-card border-slate-200/80 shadow-md">
            <CardHeader className="border-b border-slate-200/80 pb-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <CardTitle className="text-lg font-bold text-slate-900">
                    {isHindi
                      ? "छात्र प्रगति एवं उपस्थिति सूची"
                      : "Student Progress & Attendance Register"}
                  </CardTitle>
                  <CardDescription>
                    {isHindi
                      ? "दैनिक उपस्थिति, क्विज़ प्रदर्शन एवं करियर काउंसलिंग स्थिति का एकीकृत दृश्य।"
                      : "Comprehensive breakdown of attendance %, quiz scores, and career discovery status."}
                  </CardDescription>
                </div>
                <Badge variant="outline" className="text-xs self-start sm:self-auto py-1 px-3">
                  {filteredStudents.length} {isHindi ? "छात्र दिखाए गए" : "students listed"}
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="p-0">
              {loading ? (
                <div className="py-16 text-center text-slate-500">
                  <div className="animate-spin inline-block w-8 h-8 border-4 border-current border-t-transparent text-edu-blue rounded-full mb-3" />
                  <p className="text-sm font-medium">
                    {isHindi ? "डेटा लोड हो रहा है..." : "Loading monthly student progress..."}
                  </p>
                </div>
              ) : filteredStudents.length === 0 ? (
                <div className="py-16 text-center text-slate-500">
                  <Users className="h-10 w-10 text-slate-300 mx-auto mb-2" />
                  <p className="text-base font-semibold text-slate-700">
                    {isHindi ? "कोई छात्र रिकॉर्ड नहीं मिला" : "No student records found"}
                  </p>
                  <p className="text-xs text-slate-400 mt-1">
                    {isHindi
                      ? "कृपया भिन्न कक्षा या माह का चयन करें।"
                      : "Please select a different class or month."}
                  </p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm border-collapse">
                    <thead>
                      <tr className="bg-slate-50/80 text-slate-600 text-xs font-semibold uppercase tracking-wider border-b border-slate-200">
                        <th className="py-3 px-4">#</th>
                        <th className="py-3 px-4">{isHindi ? "छात्र विवरण" : "Student Details"}</th>
                        <th className="py-3 px-4">{isHindi ? "उपस्थिति दर" : "Attendance Rate"}</th>
                        <th className="py-3 px-4">{isHindi ? "क्विज़ अंक" : "Monthly Quiz Score"}</th>
                        <th className="py-3 px-4">{isHindi ? "DO निगरानी स्थिति" : "DO Status"}</th>
                        <th className="py-3 px-4">{isHindi ? "करियर काउंसलिंग" : "Counselling"}</th>
                        <th className="py-3 px-4 text-right">{isHindi ? "कार्य" : "Actions"}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredStudents.map((s, index) => {
                        const attPct = s.attendance?.percentage;
                        const quizPct = s.quizzes?.averageScorePercentage;

                        return (
                          <tr
                            key={s.studentId}
                            className="hover:bg-slate-50/60 transition-colors"
                          >
                            <td className="py-3.5 px-4 text-slate-400 font-mono text-xs">
                              {index + 1}
                            </td>
                            <td className="py-3.5 px-4">
                              <p className="font-semibold text-slate-900">{s.name}</p>
                              <p className="font-mono text-xs text-slate-500">
                                {s.studentId} {tr(" | Class ")}{s.class}
                              </p>
                            </td>

                            {/* Attendance Rate */}
                            <td className="py-3.5 px-4">
                              {attPct !== null && attPct !== undefined ? (
                                <div className="space-y-1">
                                  <div className="flex items-center justify-between text-xs font-medium">
                                    <span
                                      className={
                                        attPct >= 75 ? "text-emerald-700 font-bold" : "text-amber-700 font-bold"
                                      }
                                    >
                                      {attPct}%
                                    </span>
                                    <span className="text-slate-400">
                                      {s.attendance.presentDays}/{s.attendance.totalDays} {isHindi ? "दिन" : "days"}
                                    </span>
                                  </div>
                                  <div className="w-28 bg-slate-200 h-1.5 rounded-full overflow-hidden">
                                    <div
                                      className={`h-full rounded-full ${
                                        attPct >= 75 ? "bg-emerald-500" : "bg-amber-500"
                                      }`}
                                      style={{ width: `${Math.min(attPct, 100)}%` }}
                                    />
                                  </div>
                                </div>
                              ) : (
                                <span className="text-xs text-slate-400">{isHindi ? "रिकॉर्ड नहीं" : "No logs"}</span>
                              )}
                            </td>

                            {/* Monthly Quiz Score */}
                            <td className="py-3.5 px-4">
                              {quizPct !== null && quizPct !== undefined ? (
                                <div className="space-y-1">
                                  <div className="flex items-center justify-between text-xs font-medium">
                                    <span
                                      className={
                                        quizPct >= 70
                                          ? "text-indigo-700 font-bold"
                                          : quizPct >= 40
                                          ? "text-slate-700 font-bold"
                                          : "text-red-700 font-bold"
                                      }
                                    >
                                      {quizPct}%
                                    </span>
                                    <span className="text-slate-400">
                                      {s.quizzes.attemptsCount} {isHindi ? "क्विज़" : "quizzes"}
                                    </span>
                                  </div>
                                  <div className="w-28 bg-slate-200 h-1.5 rounded-full overflow-hidden">
                                    <div
                                      className={`h-full rounded-full ${
                                        quizPct >= 70
                                          ? "bg-indigo-500"
                                          : quizPct >= 40
                                          ? "bg-blue-400"
                                          : "bg-red-500"
                                      }`}
                                      style={{ width: `${Math.min(quizPct, 100)}%` }}
                                    />
                                  </div>
                                </div>
                              ) : (
                                <span className="text-xs text-slate-400">{isHindi ? "कोई क्विज़ नहीं दी" : "No quizzes taken"}</span>
                              )}
                            </td>

                            {/* Status Indicator */}
                            <td className="py-3.5 px-4">
                              {s.statusIndicator === "on_track" ? (
                                <Badge className="bg-emerald-50 text-emerald-700 border-emerald-200 gap-1 hover:bg-emerald-50">
                                  <CheckCircle2 className="h-3 w-3" />
                                  {isHindi ? "सामान्य / संतोषजनक" : "On Track"}
                                </Badge>
                              ) : s.statusIndicator === "low_attendance" ? (
                                <Badge className="bg-amber-50 text-amber-700 border-amber-200 gap-1 hover:bg-amber-50">
                                  <AlertTriangle className="h-3 w-3" />
                                  {isHindi ? "कम उपस्थिति (<75%)" : "Low Attendance"}
                                </Badge>
                              ) : (
                                <Badge className="bg-red-50 text-red-700 border-red-200 gap-1 hover:bg-red-50">
                                  <AlertTriangle className="h-3 w-3" />
                                  {isHindi ? "शैक्षणिक सहायता चाहिए" : "Needs Support"}
                                </Badge>
                              )}
                            </td>

                            {/* Career Discovery status badge */}
                            <td className="py-3.5 px-4">
                              <Badge variant="outline" className="gap-1 border-indigo-200 text-indigo-700 bg-indigo-50/50">
                                <Compass className="h-3 w-3" />
                                {s.counsellingStatus === "complete" ? tr("Complete") : s.counsellingStatus === "in_progress" ? tr("In Progress") : tr("Not Started")}
                              </Badge>
                            </td>

                            {/* Actions */}
                            <td className="py-3.5 px-4 text-right">
                              <Link to={`/schooladmin/counselling/students/${encodeURIComponent(s.studentId)}`}>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  className="h-8 text-xs text-indigo-600 hover:text-indigo-800 hover:bg-indigo-50"
                                >
                                  {isHindi ? "रिपोर्ट देखें" : "View Dossier"}
                                </Button>
                              </Link>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </main>

      <Footer />
    </div>
  );
};

export default AdminAttendanceReports;
