import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { toast } from '@/components/ui/use-toast';
import {
  ArrowLeft,
  Award,
  BookOpen,
  Calendar,
  CheckCircle2,
  TrendingUp,
  FileSpreadsheet,
  GraduationCap,
  Sparkles,
  Printer,
  Target,
  BarChart3,
  Search,
  Filter
} from 'lucide-react';
import axios from 'axios';
import Cookies from 'js-cookie';
import { tr } from '@/lib/tr';
import { useLanguage } from '@/hooks/useLanguage';

const API_BASE = import.meta.env.VITE_API_URL || '';

interface ExamSubjectItem {
  key: string;
  name: string;
  nameHindi?: string;
  maxMarks: number;
  passMarks?: number;
  teacher?: string;
}

interface ExamReportItem {
  examId: string;
  examName: string;
  examType: string;
  subjectScope?: 'all_subjects' | 'single_subject';
  singleSubjectKey?: string;
  month: string;
  academicYear: string;
  maxMarksPerSubject: number;
  totalMaxMarks: number;
  subjects: ExamSubjectItem[];
  score: {
    sNo: number;
    studentId: string;
    rollNo: string;
    studentName: string;
    stream: string;
    vocationalTrade: string;
    marks: {
      hindi?: number;
      vocational?: number;
      physics?: number;
      chemistry?: number;
      streamSubject?: number;
      english?: number;
      [key: string]: number | undefined;
    };
    totalMarks: number;
    percentage: number;
    division: string;
    result: string;
  };
}

const StudentExamResultsPage: React.FC = () => {
  useLanguage(); // re-render tr() text when the language is switched
  const navigate = useNavigate();
  const [reports, setReports] = useState<ExamReportItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [studentInfo, setStudentInfo] = useState<{ name: string; rollNo: string; studentId: string; className?: string } | null>(null);
  const [categoryFilter, setCategoryFilter] = useState<'all' | 'term' | 'class_test'>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');

  useEffect(() => {
    // Resolve the signed-in student. Login stores { student: {...} }; currentUser is flat.
    const readStudent = (raw: string | null | undefined) => {
      if (!raw) return null;
      try {
        const parsed = JSON.parse(raw);
        const s = parsed?.student || parsed;
        return s?.studentId ? s : null;
      } catch {
        return null;
      }
    };
    const signedIn =
      readStudent(Cookies.get('student')) ||
      readStudent(localStorage.getItem('student')) ||
      readStudent(localStorage.getItem('currentUser'));

    // Never fall back to another student's marks.
    if (!signedIn) {
      navigate('/login');
      return;
    }
    const studentId: string = signedIn.studentId;

    setStudentInfo({
      name: signedIn.name || '',
      rollNo: signedIn.username || '',
      studentId,
      className: signedIn.class || '',
    });

    const fetchReports = async () => {
      try {
        setLoading(true);
        const res = await axios.get(`${API_BASE}/api/exam-results/student/${encodeURIComponent(studentId)}`);
        if (res.data.success && res.data.data.length > 0) {
          setReports(res.data.data);
          if (res.data.data[0]?.score?.studentName) {
            setStudentInfo((prev) => ({
              ...prev!,
              name: res.data.data[0].score.studentName,
              rollNo: res.data.data[0].score.rollNo,
            }));
          }
        }
      } catch (err: any) {
        console.error('Failed to load student exam results:', err);
        toast({
          title: tr("Notice"),
          description: tr("Could not load exam report card. Please try again."),
          variant: 'destructive',
        });
      } finally {
        setLoading(false);
      }
    };

    fetchReports();
  }, []);

  // Filtered reports
  const filteredReports = useMemo(() => {
    return reports.filter((r) => {
      const isClassTest = r.examType === 'class_test' || r.subjectScope === 'single_subject';
      if (categoryFilter === 'term' && isClassTest) return false;
      if (categoryFilter === 'class_test' && !isClassTest) return false;

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        return (
          r.examName.toLowerCase().includes(q) ||
          (r.month && r.month.toLowerCase().includes(q))
        );
      }
      return true;
    });
  }, [reports, categoryFilter, searchQuery]);

  // Overall student statistics
  const summaryStats = useMemo(() => {
    if (reports.length === 0) {
      return { totalExams: 0, avgPercentage: 0, highestPercentage: 0, actionNeededCount: 0 };
    }
    const totalExams = reports.length;
    const avgPercentage = Math.round(
      reports.reduce((acc, r) => acc + (r.score?.percentage || 0), 0) / totalExams
    );
    const highestPercentage = Math.max(
      ...reports.map((r) => r.score?.percentage || 0)
    );
    const actionNeededCount = reports.filter((r) => r.score?.result !== 'PASS').length;

    return { totalExams, avgPercentage, highestPercentage, actionNeededCount };
  }, [reports]);

  return (
    <div className="glass-page-bg flex flex-col min-h-screen">
      <Header />

      <main className="flex-1 w-full max-w-5xl mx-auto px-4 sm:px-6 py-6 md:py-8">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
          <div className="flex items-center gap-3">
            <Button
              variant="outline"
              size="icon"
              onClick={() => navigate('/student')}
              className="h-10 w-10 shrink-0 rounded-xl"
            >
              <ArrowLeft className="h-5 w-5" />
            </Button>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
                  {tr("Academic Performance & Report Card")}</h1>
                {studentInfo?.className && <Badge className="bg-blue-600 text-white font-medium">{tr("Class ")}{studentInfo.className}</Badge>}
              </div>
              <p className="text-sm text-slate-500">
                {tr("Official Continuous Comprehensive Evaluation (CCE) • Unit Tests & Subject Assessments")}</p>
            </div>
          </div>

          <Button
            variant="outline"
            onClick={() => window.print()}
            className="gap-2 rounded-xl text-xs font-semibold print:hidden shadow-xs hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <Printer className="h-4 w-4" />
            {tr("Print Report Card")}</Button>
        </div>

        {/* Student Profile Overview Card */}
        {studentInfo && (
          <Card className="bg-gradient-to-r from-blue-900 via-blue-800 to-slate-900 text-white border-0 shadow-lg rounded-2xl mb-8 p-6">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
              <div className="flex items-center gap-4">
                <div className="h-16 w-16 rounded-2xl bg-white/10 backdrop-blur-md flex items-center justify-center text-white border border-white/20 shadow-inner shrink-0">
                  <GraduationCap className="h-8 w-8 text-blue-200" />
                </div>
                <div>
                  <h2 className="text-xl font-bold tracking-tight">{studentInfo.name}</h2>
                  <div className="flex flex-wrap items-center gap-2 mt-1 text-xs text-blue-200">
                    <span className="font-mono bg-white/10 px-2 py-0.5 rounded font-bold">
                      {tr("Roll No: ")}{studentInfo.rollNo}
                    </span>
                    {studentInfo.className && (
                      <>
                        <span>•</span>
                        <span>{tr("Class ")}{studentInfo.className}</span>
                      </>
                    )}
                  </div>
                </div>
              </div>

              {/* Progress Summary Metrics */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 w-full sm:w-auto">
                <div className="bg-white/10 backdrop-blur-sm px-3.5 py-2 rounded-xl text-center border border-white/10">
                  <span className="text-[10px] uppercase font-semibold text-blue-200 block">
                    {tr("Total Tests")}</span>
                  <span className="text-xl font-bold font-mono">{summaryStats.totalExams}</span>
                </div>
                <div className="bg-white/10 backdrop-blur-sm px-3.5 py-2 rounded-xl text-center border border-white/10">
                  <span className="text-[10px] uppercase font-semibold text-blue-200 block">
                    {tr("Average %")}</span>
                  <span className="text-xl font-bold font-mono">{summaryStats.avgPercentage}%</span>
                </div>
                <div className="bg-white/10 backdrop-blur-sm px-3.5 py-2 rounded-xl text-center border border-white/10">
                  <span className="text-[10px] uppercase font-semibold text-blue-200 block">
                    {tr("Highest %")}</span>
                  <span className="text-xl font-bold font-mono text-emerald-300">{summaryStats.highestPercentage}%</span>
                </div>
                <div className="bg-white/10 backdrop-blur-sm px-3.5 py-2 rounded-xl text-center border border-white/10">
                  <span className="text-[10px] uppercase font-semibold text-blue-200 block">
                    {tr("Action Needed")}</span>
                  <span className="text-xl font-bold font-mono text-amber-300">{summaryStats.actionNeededCount}</span>
                </div>
              </div>
            </div>
          </Card>
        )}

        {/* Filter Pills and Search Bar */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 mb-6 print:hidden">
          <Tabs
            value={categoryFilter}
            onValueChange={(val: any) => setCategoryFilter(val)}
            className="w-full sm:w-auto"
          >
            <TabsList className="bg-slate-200/70 dark:bg-slate-800 p-1 rounded-xl h-auto">
              <TabsTrigger value="all" className="rounded-lg text-xs font-semibold px-3 py-1.5">
                {tr("All Assessments (")}{reports.length})
              </TabsTrigger>
              <TabsTrigger value="term" className="rounded-lg text-xs font-semibold px-3 py-1.5">
                {tr("🏫 Term Exams (")}{reports.filter((r) => r.examType !== 'class_test' && r.subjectScope !== 'single_subject').length})
              </TabsTrigger>
              <TabsTrigger value="class_test" className="rounded-lg text-xs font-semibold px-3 py-1.5">
                {tr("📝 Class Tests (")}{reports.filter((r) => r.examType === 'class_test' || r.subjectScope === 'single_subject').length})
              </TabsTrigger>
            </TabsList>
          </Tabs>

          <div className="relative w-full sm:w-64">
            <Search className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder={tr("Filter assessments...")}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-1.5 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
        </div>

        {/* Exam Terms Cards */}
        {loading ? (
          <div className="space-y-6">
            {[1, 2].map((k) => (
              <Card key={k} className="bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm animate-pulse">
                <div className="flex justify-between items-center mb-6">
                  <div className="space-y-2">
                    <div className="h-5 w-48 bg-slate-200 dark:bg-slate-800 rounded-lg"></div>
                    <div className="h-3.5 w-72 bg-slate-100 dark:bg-slate-800/60 rounded"></div>
                  </div>
                  <div className="h-8 w-28 bg-slate-200 dark:bg-slate-800 rounded-xl"></div>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                  {[1, 2, 3, 4, 5, 6].map((i) => (
                    <div key={i} className="h-24 bg-slate-100 dark:bg-slate-800/50 rounded-xl"></div>
                  ))}
                </div>
              </Card>
            ))}
          </div>
        ) : filteredReports.length === 0 ? (
          <div className="py-16 text-center bg-white dark:bg-slate-900 rounded-2xl border border-dashed border-slate-300 dark:border-slate-800 p-8 shadow-xs">
            <Award className="h-12 w-12 text-slate-300 mx-auto mb-3" />
            <h3 className="text-base font-semibold text-slate-800 dark:text-slate-200">
              {tr("No Exam Records Found")}</h3>
            <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
              {tr("No assessments match the selected category filter for roll number ")}{studentInfo?.rollNo}.
            </p>
          </div>
        ) : (
          <div className="space-y-6">
            {filteredReports.map((report) => {
              const sc = report.score;
              const isClassTest = report.examType === 'class_test' || report.subjectScope === 'single_subject';
              const isPass = sc.result === 'PASS';

              // Build dynamic subject list
              const subjectList = (report.subjects && report.subjects.length > 0)
                ? report.subjects.map((sub) => {
                    const subjectKey = sub.key;
                    const rawMark = (sc.marks as any)[subjectKey];
                    const absent = rawMark === null || rawMark === 'AB';
                    const marks = absent ? 0 : Number(rawMark) || 0;
                    const subjectName =
                      subjectKey === 'streamSubject'
                        ? sc.stream === 'Maths'
                          ? 'Maths'
                          : 'Biology'
                        : subjectKey === 'vocational'
                        ? sc.vocationalTrade || sub.name || 'Vocational'
                        : sub.name;
                    const maxMarks = sub.maxMarks || report.maxMarksPerSubject || report.totalMaxMarks;
                    const passMarks = sub.passMarks || Math.ceil(maxMarks * 0.33);

                    return {
                      key: subjectKey,
                      name: subjectName,
                      marks,
                      maxMarks,
                      passMarks,
                      absent,
                      teacher: sub.teacher || '',
                    };
                  })
                : [
                    { key: 'hindi', name: 'Hindi', marks: sc.marks.hindi ?? 0, maxMarks: report.maxMarksPerSubject, passMarks: Math.ceil(report.maxMarksPerSubject * 0.33), absent: false, teacher: '' },
                    { key: 'vocational', name: sc.vocationalTrade || 'Vocational', marks: sc.marks.vocational ?? 0, maxMarks: report.maxMarksPerSubject, passMarks: Math.ceil(report.maxMarksPerSubject * 0.33), absent: false, teacher: '' },
                    { key: 'physics', name: 'Physics', marks: sc.marks.physics ?? 0, maxMarks: report.maxMarksPerSubject, passMarks: Math.ceil(report.maxMarksPerSubject * 0.33), absent: false, teacher: '' },
                    { key: 'chemistry', name: 'Chemistry', marks: sc.marks.chemistry ?? 0, maxMarks: report.maxMarksPerSubject, passMarks: Math.ceil(report.maxMarksPerSubject * 0.33), absent: false, teacher: '' },
                    { key: 'streamSubject', name: sc.stream === 'Maths' ? 'Maths' : 'Biology', marks: sc.marks.streamSubject ?? 0, maxMarks: report.maxMarksPerSubject, passMarks: Math.ceil(report.maxMarksPerSubject * 0.33), absent: false, teacher: '' },
                    { key: 'english', name: 'English', marks: sc.marks.english ?? 0, maxMarks: report.maxMarksPerSubject, passMarks: Math.ceil(report.maxMarksPerSubject * 0.33), absent: false, teacher: '' },
                  ];

              return (
                <Card
                  key={report.examId}
                  className="bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 shadow-md rounded-2xl overflow-hidden"
                >
                  <CardHeader className="p-5 border-b border-slate-100 dark:border-slate-800/80 bg-slate-50/50 dark:bg-slate-900/50">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2.5 flex-wrap">
                          <CardTitle className="text-lg font-bold text-slate-900 dark:text-slate-100">
                            {report.examName}
                          </CardTitle>
                          <Badge
                            variant="outline"
                            className="text-xs px-2 py-0.5 font-semibold border-blue-200 dark:border-blue-800 text-blue-700 dark:text-blue-300"
                          >
                            {isClassTest ? tr("📝 Single-Subject Class Test") : tr("🏫 School Term Exam")}
                          </Badge>
                          <Badge
                            className={
                              isPass
                                ? 'bg-emerald-600 hover:bg-emerald-600 text-white font-semibold text-xs px-2.5 py-1 rounded-md shadow-xs'
                                : 'bg-amber-600 hover:bg-amber-600 text-white font-semibold text-xs px-2.5 py-1 rounded-md shadow-xs flex items-center gap-1'
                            }
                          >
                            {isPass ? tr("Proficient / Passed") : tr("Action Needed")}
                          </Badge>
                        </div>
                        <CardDescription className="text-xs text-slate-500 mt-1">
                          {isClassTest ? (
                            <>
                              {tr("Subject Test • Month: ")}{report.month || tr("Current")} {report.academicYear} {tr(" • Max Marks: ")}{report.totalMaxMarks} {tr(" • Minimum Proficiency Benchmark: ")}{Math.ceil(report.totalMaxMarks * 0.33)} {tr(" marks")}</>
                          ) : (
                            <>
                              {tr("Chhattisgarh State Board Standard • Month: ")}{tr(report.month || '')} {report.academicYear} {tr(" • Max Marks per subject: ")}{report.maxMarksPerSubject} {tr(" • Aggregate: ")}{report.totalMaxMarks}
                            </>
                          )}
                        </CardDescription>
                      </div>

                      {/* Score Summary Pills */}
                      <div className="flex items-center gap-2">
                        <div className="px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-center">
                          <span className="text-[10px] text-slate-400 block font-semibold">{tr("Total")}</span>
                          <span className="text-sm font-bold font-mono text-slate-800 dark:text-slate-200">
                            {sc.totalMarks} / {report.totalMaxMarks}
                          </span>
                        </div>
                        <div className="px-3 py-1.5 rounded-xl bg-blue-50 dark:bg-blue-950/50 text-center text-blue-700 dark:text-blue-300">
                          <span className="text-[10px] block font-semibold">{tr("Percentage")}</span>
                          <span className="text-sm font-bold font-mono">{sc.percentage}%</span>
                        </div>
                        <div className="px-3 py-1.5 rounded-xl bg-amber-50 dark:bg-amber-950/50 text-center text-amber-700 dark:text-amber-300">
                          <span className="text-[10px] block font-semibold">{isClassTest ? tr("Benchmark") : tr("Division")}</span>
                          <span className="text-sm font-bold font-mono">
                            {isClassTest
                              ? isPass
                                ? tr("Cleared")
                                : tr("Support")
                              : sc.division === 'F'
                              ? tr("Action Needed")
                              : sc.division
                              ? `${tr('Division')} ${sc.division}`
                              : tr("Action Needed")}
                          </span>
                        </div>
                      </div>
                    </div>
                  </CardHeader>

                  <CardContent className="p-5">
                    {/* Dynamic Subject Marks Cards */}
                    {isClassTest ? (
                      /* Single-Subject Test Spotlight Layout */
                      <div className="mb-4">
                        {subjectList.map((sub) => {
                          const isSubPass = sub.marks >= sub.passMarks;
                          const pct = sub.maxMarks > 0 ? Math.round((sub.marks / sub.maxMarks) * 100) : 0;

                          return (
                            <div
                              key={sub.key}
                              className={`p-4 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                                isSubPass
                                  ? 'bg-slate-50 dark:bg-slate-800/40 border-slate-200 dark:border-slate-800'
                                  : 'bg-amber-50/50 dark:bg-amber-950/30 border-amber-200 dark:border-amber-900/50'
                              }`}
                            >
                              <div className="space-y-1">
                                <div className="flex items-center gap-2">
                                  <BookOpen className="h-4 w-4 text-blue-600" />
                                  <span className="font-bold text-base text-slate-900 dark:text-slate-100">
                                    {tr(sub.name)}
                                  </span>
                                  <span className="text-xs text-slate-500">
                                    ({sub.teacher})
                                  </span>
                                </div>
                                <p className="text-xs text-slate-500">
                                  {tr("Minimum passing benchmark: ")}{sub.passMarks} {tr(" of ")}{sub.maxMarks} {tr(" marks (33%)")}</p>
                              </div>

                              <div className="flex items-center gap-6">
                                <div className="text-center sm:text-right">
                                  <span
                                    className={`text-2xl font-black font-mono ${
                                      isSubPass ? 'text-slate-900 dark:text-slate-100' : 'text-amber-600 dark:text-amber-400'
                                    }`}
                                  >
                                    {sub.absent ? tr("AB") : sub.marks}
                                  </span>
                                  <span className="text-xs text-slate-400 font-mono"> / {sub.maxMarks}</span>
                                  <span className="text-xs text-blue-600 block font-mono font-semibold">
                                    {pct}%
                                  </span>
                                </div>

                                <Badge
                                  className={`text-xs font-bold px-3 py-1 ${
                                    isSubPass
                                      ? 'bg-emerald-600 text-white'
                                      : 'bg-amber-600 text-white'
                                  }`}
                                >
                                  {isSubPass ? tr("Cleared") : tr("Needs Support")}
                                </Badge>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    ) : (
                      /* Multi-Subject Term Exam Grid */
                      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 mb-4">
                        {subjectList.map((sub) => {
                          const isSubPass = sub.marks >= sub.passMarks;
                          const pct = sub.maxMarks > 0 ? Math.round((sub.marks / sub.maxMarks) * 100) : 0;

                          return (
                            <div
                              key={tr(sub.name)}
                              className={`p-3 rounded-xl border transition-all ${
                                isSubPass
                                  ? 'bg-slate-50 dark:bg-slate-800/40 border-slate-200 dark:border-slate-800'
                                  : 'bg-amber-50/50 dark:bg-amber-950/30 border-amber-200 dark:border-amber-900/50'
                              }`}
                            >
                              <p className="text-xs font-semibold text-slate-700 dark:text-slate-300 truncate">
                                {tr(sub.name)}
                              </p>
                              <div className="flex items-baseline justify-between mt-1">
                                <span
                                  className={`text-xl font-bold font-mono ${
                                    isSubPass ? 'text-slate-900 dark:text-slate-100' : 'text-amber-600 dark:text-amber-400'
                                  }`}
                                >
                                  {sub.absent ? tr("AB") : sub.marks}
                                </span>
                                <span className="text-[10px] text-slate-400 font-mono">
                                  /{sub.maxMarks}
                                </span>
                              </div>
                              <Progress value={pct} className="h-1.5 mt-2" />
                              <div className="flex items-center justify-between mt-1.5">
                                <p className="text-[10px] text-slate-400 truncate max-w-[90px]">
                                  {sub.teacher}
                                </p>
                                {!isSubPass && (
                                  <span className="text-[9px] font-semibold text-amber-700 dark:text-amber-300 bg-amber-100 dark:bg-amber-950 px-1 py-0.2 rounded">
                                    {tr("Support")}</span>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}

                    {/* Constructive Support & Growth Feedback Note */}
                    {!isPass ? (
                      <div className="p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60 flex items-start gap-3">
                        <Sparkles className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" />
                        <div className="text-xs text-amber-900 dark:text-amber-200">
                          <p className="font-bold text-sm">{tr("Personalized Growth & Support Plan Active")}</p>
                          <p className="mt-0.5 text-amber-800/90 dark:text-amber-300/80 leading-relaxed">
                            {tr("Every assessment is a learning milestone. Dedicated zero-period reinforcement clinics, formula revision drills, and peer study partners are available to help you reach complete subject mastery.")}</p>
                        </div>
                      </div>
                    ) : (
                      <div className="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/60 flex items-start gap-3">
                        <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0 mt-0.5" />
                        <div className="text-xs text-emerald-900 dark:text-emerald-200">
                          <p className="font-bold text-sm">{tr("Solid Subject Proficiency Demonstrated")}</p>
                          <p className="mt-0.5 text-emerald-800/90 dark:text-emerald-300/80 leading-relaxed">
                            {tr("Excellent performance! Continue regular revision of high-yield board question patterns to maintain your momentum towards 1st Division and Board distinctions.")}</p>
                        </div>
                      </div>
                    )}
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
};

export default StudentExamResultsPage;
