import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate, useSearchParams, useParams } from 'react-router-dom';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Progress } from '@/components/ui/progress';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import { toast } from '@/components/ui/use-toast';
import {
  ResponsiveContainer,
  RadarChart,
  Radar,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  ComposedChart,
  Line,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as RechartsTooltip,
  Legend,
} from 'recharts';
import {
  BarChart3,
  ArrowLeft,
  Award,
  BookOpen,
  Calendar,
  CheckCircle2,
  TrendingUp,
  TrendingDown,
  XCircle,
  AlertTriangle,
  AlertOctagon,
  FileSpreadsheet,
  Users,
  Search,
  Printer,
  Download,
  Sparkles,
  Compass,
  GraduationCap,
  Activity,
  Layers,
  School,
  Target,
  Zap,
  HelpCircle,
  ArrowUpRight,
  ShieldAlert,
  UserCheck,
  FileText,
  Clock,
  HeartHandshake,
} from 'lucide-react';
import axios from 'axios';
import { getStaffScope, classListQuery } from '@/lib/session';
import { tr } from '@/lib/tr';
import { useLanguage } from '@/hooks/useLanguage';

interface SchoolClass {
  classId: string;
  className: string;
  section?: string;
  stream?: string;
  subject?: string;
  students?: string[];
  schoolId?: string;
}

const API_BASE = import.meta.env.VITE_API_URL || '';

interface SpiderDataPoint {
  subject: string;
  studentScore?: number;
  classAverage: number;
  fullMark: number;
}

interface WeakStudentItem {
  rollNo: string;
  studentName: string;
  stream: string;
  marks: number;
  maxMarks: number;
  percentage: number;
  passMarks: number;
  isFailing: boolean;
  gapFromPass: number;
  gapFromClassAvg: number;
  attendanceRate: number | null;
  absentDays: number;
  diagnosis: string;
  recommendedIntervention: string;
}

interface HighYieldTopic {
  topic: string;
  weightage: string;
  why: string;
}

interface PeerMentor {
  rollNo: string;
  studentName: string;
  marks: number;
  maxMarks: number;
  subjectName: string;
}

interface FailingSubjectDetail {
  subject: string;
  marks: number;
  maxMarks: number;
  passMarks: number;
  deficit: number;
}

interface CounselingDossier {
  category: string;
  headline: string;
  whatTheyLack: string;
  whatTheyNeed: string;
  totalPassDeficitMarks: number;
  failingSubjectDetails: FailingSubjectDetail[];
  consecutiveDaysNeededFor75: number;
  peerMentor: PeerMentor | null;
  highYieldTopics: HighYieldTopic[];
}

interface StudentProfile {
  studentId: string;
  rollNo: string;
  studentName: string;
  stream: string;
  vocationalTrade: string;
  attendance: {
    totalDays: number;
    presentDays: number;
    lateDays: number;
    absentDays: number;
    excusedDays: number;
    attendanceRate: number | null;
    attendanceTier: string;
  };
  currentPerformance: {
    totalMarks: number;
    percentage: number;
    division: string;
    result: string;
  };
  spiderChartData: SpiderDataPoint[];
  subjectScoresList: Array<{ name: string; pct: number; marks: number; max: number }>;
  strongestSubject: { name: string; pct: number; marks?: number; max?: number } | null;
  weakestSubject: { name: string; pct: number; marks?: number; max?: number } | null;
  failingSubjects: Array<{ name: string; pct: number }>;
  examHistory: Array<{
    examId: string;
    examName: string;
    month: string;
    totalMarks: number;
    percentage: number;
    division: string;
    result: string;
  }>;
  trajectory: string;
  quadrant: string;
  riskTier: string;
  recommendation: string;
  counselingDossier?: CounselingDossier;
}

interface SubjectInsight {
  key: string;
  name: string;
  nameHindi?: string;
  teacher?: string;
  maxMarks: number;
  passMarks: number;
  enrolled: number;
  passed: number;
  failed: number;
  passRate: number;
  avgScore: number;
  avgPercentage: number;
  highest: number;
  lowest: number;
  weakCount?: number;
  weakStudentsList?: WeakStudentItem[];
  failedStudentList: Array<{ rollNo: string; studentName: string; marks: number }>;
}

interface Mission100 {
  totalStudents: number;
  currentPassed: number;
  currentFailed: number;
  currentPassRate: number;
  targetPassRate: number;
  totalClassDeficitMarks: number;
  quickWinCount: number;
  quickWinStudents: Array<{
    rollNo: string;
    studentName: string;
    stream: string;
    deficitMarks: number;
    weakestSubject: string;
    attendanceRate: number | null;
  }>;
  attendanceRiskCount: number;
  attendanceRiskStudents: Array<{
    rollNo: string;
    studentName: string;
    attendanceRate: number | null;
    daysAbsent: number;
    daysNeededFor75: number;
  }>;
  remedialSchedule: Array<{
    day: string;
    time: string;
    subject: string;
    focus: string;
    teacher: string;
    venue: string;
  }>;
}

interface AvailableExamItem {
  examId: string;
  academicYear?: string;
  examName: string;
  month: string;
  examType: string;
  status?: string;
  subjectScope: string;
  totalMaxMarks: number;
  maxMarksPerSubject: number;
  isMultiSubject: boolean;
}

interface StatisticalAnalysis {
  correlationCoefficient: number | null;
  correlationStrength: string;
  regressionFormula: string;
  slope: number | null;
  intercept: number | null;
  sampleSize: number;
  quadrants: {
    q1_highAttendance_highScore: number;
    q2_lowAttendance_highScore: number;
    q3_highAttendance_lowScore: number;
    q4_lowAttendance_lowScore: number;
  };
}

interface AnalyticsData {
  classId: string;
  className: string;
  section: string;
  totalStudents: number;
  activeExam?: AvailableExamItem;
  availableExams?: AvailableExamItem[];
  statisticalAnalysis?: StatisticalAnalysis;
  classAverageSpider: SpiderDataPoint[];
  termProgression: Array<{
    examId: string;
    examName: string;
    month: string;
    academicYear?: string;
    maxMarksPerSubject?: number;
    totalMaxMarks?: number;
    classAveragePercentage: number;
    passRate: number;
    enrolled: number;
    passed: number;
    failed: number;
  }>;
  subjectInsights: SubjectInsight[];
  correlationData: Array<{
    rollNo: string;
    studentName: string;
    stream: string;
    attendanceRate: number | null;
    academicScore: number;
    result: string;
    division: string;
    riskTier: string;
  }>;
  studentProfiles: StudentProfile[];
  mission100?: Mission100;
  summaryMetrics: {
    totalEnrolled: number;
    averageAttendance: number | null;
    averageAcademicScore: number;
    criticalAttendanceCount: number;
    atRiskStudentsCount: number;
    distinctionCount: number;
  };
}

// Attendance is null when none has been recorded; never show it as 0% or 100%.
const fmtAttendance = (rate: number | null | undefined) =>
  rate === null || rate === undefined ? 'Not recorded' : `${rate}%`;
const isLowAttendance = (rate: number | null | undefined) =>
  rate !== null && rate !== undefined && rate < 75;

const ClassPerformanceAnalyticsPage: React.FC = () => {
  useLanguage(); // re-render tr() text when the language is switched
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { classId: routeClassId } = useParams<{ classId?: string }>();

  const [loading, setLoading] = useState<boolean>(true);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [data, setData] = useState<AnalyticsData | null>(null);

  // Multi-Class Management
  const [availableClasses, setAvailableClasses] = useState<SchoolClass[]>([]);
  const [selectedClassId, setSelectedClassId] = useState<string>(
    routeClassId || searchParams.get('classId') || ''
  );

  // Active Assessment Benchmark Selector
  const [selectedExamId, setSelectedExamId] = useState<string>('');

  // Selected student for spider chart drilldown
  const [selectedRollNo, setSelectedRollNo] = useState<string>('');

  // Filters for Student Dossier table
  const [streamFilter, setStreamFilter] = useState<string>('all');
  const [riskFilter, setRiskFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Subject Weak Students Interactive Explorer State
  const [activeSubjectKey, setActiveSubjectKey] = useState<string>('physics');
  const [weakSubjectFilter, setWeakSubjectFilter] = useState<'all' | 'failing'>('all');
  const [subjectSearchQuery, setSubjectSearchQuery] = useState<string>('');

  // 0. Fetch classes list
  const fetchClasses = async () => {
    try {
      // Only the signed-in teacher's classes (or the admin's school's classes).
      const scope = getStaffScope();
      if (!scope) {
        navigate('/login');
        return;
      }
      const res = await axios.get(`${API_BASE}/api/classes?${classListQuery(scope)}`);
      if (res.data && Array.isArray(res.data) && res.data.length > 0) {
        const valid = res.data.filter((c: any) => c.classId);
        valid.sort((a: any, b: any) => a.classId.localeCompare(b.classId));
        setAvailableClasses(valid);
        if (routeClassId && valid.some((c: any) => c.classId === routeClassId)) {
          setSelectedClassId(routeClassId);
        } else if (!valid.some((c: any) => c.classId === selectedClassId)) {
          setSelectedClassId(valid[0].classId);
        }
      }
    } catch (err) {
      console.error('Failed to load classes:', err);
    }
  };

  useEffect(() => {
    fetchClasses();
  }, []);

  const fetchAnalytics = async (examIdParam?: string, classIdParam?: string) => {
    try {
      if (!data) {
        setLoading(true);
      } else {
        setIsRefreshing(true);
      }
      const targetId = examIdParam !== undefined ? examIdParam : selectedExamId;
      const targetClassId = classIdParam !== undefined ? classIdParam : selectedClassId;
      const url = targetId
        ? `${API_BASE}/api/academic-analytics/class/${targetClassId}?examId=${targetId}`
        : `${API_BASE}/api/academic-analytics/class/${targetClassId}`;

      const res = await axios.get(url);
      if (res.data.success) {
        setData(res.data);
        if (res.data.activeExam?.examId) {
          setSelectedExamId(res.data.activeExam.examId);
        }
        const qRoll = searchParams.get('rollNo');
        if (qRoll && res.data.studentProfiles.some((s: StudentProfile) => s.rollNo === qRoll)) {
          setSelectedRollNo(qRoll);
        } else if (res.data.studentProfiles.length > 0) {
          setSelectedRollNo(res.data.studentProfiles[0].rollNo);
        }

        if (res.data.subjectInsights && res.data.subjectInsights.length > 0) {
          const defaultSub = res.data.subjectInsights.find((s: SubjectInsight) => s.key === activeSubjectKey) || res.data.subjectInsights[0];
          setActiveSubjectKey(defaultSub.key);
        }
      }
    } catch (err: any) {
      console.error('Failed to load academic analytics:', err);
      // 404 = this class has no exams yet; the page shows an empty state instead.
      if (err.response?.status === 404) {
        setData(null);
        return;
      }
      toast({
        title: tr("Error loading analytics"),
        description: err.response?.data?.message || err.message,
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    if (selectedClassId) {
      const qExam = searchParams.get('examId') || undefined;
      fetchAnalytics(qExam, selectedClassId);
    }
  }, [selectedClassId]);

  const selectedStudent = useMemo(() => {
    if (!data) return null;
    return data.studentProfiles.find((s) => s.rollNo === selectedRollNo) || data.studentProfiles[0];
  }, [data, selectedRollNo]);

  // Active Subject Insight for the Weak Students Explorer
  const activeSubjectInsight = useMemo(() => {
    if (!data || !data.subjectInsights) return null;
    return (
      data.subjectInsights.find((s) => s.key === activeSubjectKey) ||
      data.subjectInsights[0]
    );
  }, [data, activeSubjectKey]);

  // Filtered Weak Students in the selected subject
  const filteredWeakStudents = useMemo(() => {
    if (!activeSubjectInsight || !activeSubjectInsight.weakStudentsList) return [];
    let list = activeSubjectInsight.weakStudentsList;

    if (weakSubjectFilter === 'failing') {
      list = list.filter((s) => s.isFailing);
    }

    if (subjectSearchQuery.trim()) {
      const q = subjectSearchQuery.toLowerCase();
      list = list.filter(
        (s) =>
          s.studentName.toLowerCase().includes(q) || s.rollNo.includes(q)
      );
    }

    return list;
  }, [activeSubjectInsight, weakSubjectFilter, subjectSearchQuery]);

  // Filtered student roster for Section 4 (Student Diagnostic Dossier)
  const filteredStudents = useMemo(() => {
    if (!data) return [];
    return data.studentProfiles.filter((s) => {
      const matchesSearch =
        s.studentName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        s.rollNo.includes(searchQuery);

      const matchesStream =
        streamFilter === 'all'
          ? true
          : streamFilter === 'Maths'
          ? s.stream === 'Maths'
          : s.stream === 'Biology';

      const matchesRisk =
        riskFilter === 'all'
          ? true
          : riskFilter === 'critical'
          ? s.riskTier.includes('Critical') || s.currentPerformance.result === 'FAIL'
          : riskFilter === 'attendance'
          ? isLowAttendance(s.attendance.attendanceRate)
          : riskFilter === 'distinction'
          ? s.currentPerformance.division === 'I'
          : true;

      return matchesSearch && matchesStream && matchesRisk;
    });
  }, [data, searchQuery, streamFilter, riskFilter]);

  // Export CSV for Students Needing Support in active subject
  const handleExportWeakStudentsCSV = (sub: SubjectInsight) => {
    const list = sub.weakStudentsList || [];
    if (list.length === 0) {
      toast({
        title: tr("All Students Proficient"),
        description: `All students met or exceeded benchmark in ${tr(sub.name || '')}!`,
      });
      return;
    }

    const headers = [
      'Roll No',
      'Student Name',
      'Stream',
      'Subject',
      'Marks Obtained',
      'Max Marks',
      'Percentage (%)',
      'Pass Marks',
      'Status',
      'Gap to Benchmark',
      'Gap from Class Avg (%)',
      'School Attendance (%)',
      'Days Absent',
    ];

    const rows = list.map((s) => [
      s.rollNo,
      `"${s.studentName}"`,
      s.stream,
      `"${tr(sub.name || '')}"`,
      s.marks,
      s.maxMarks,
      `${s.percentage}%`,
      s.passMarks,
      s.isFailing ? 'Action Needed' : 'Growth Area (<45%)',
      s.gapFromPass,
      `${s.gapFromClassAvg}%`,
      fmtAttendance(s.attendanceRate),
      s.absentDays,
    ]);

    const csvContent =
      'data:text/csv;charset=utf-8,' +
      [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute(
      'download',
      `Class_${(data?.className || '') + (data?.section || '')}_${sub.name.replace(/[^a-zA-Z0-9]/g, '_')}_Support_Roster.csv`
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    toast({
      title: tr("CSV Exported"),
      description: `Downloaded ${tr(sub.name || '')} support roster (${list.length} students).`,
    });
  };

  const scrollToRadar = (rollNo: string) => {
    setSelectedRollNo(rollNo);
    const radarElem = document.getElementById('student-radar-section');
    if (radarElem) {
      radarElem.scrollIntoView({ behavior: 'smooth', block: 'center' });
    } else {
      window.scrollTo({ top: 220, behavior: 'smooth' });
    }
  };

  if (loading && !data) {
    return (
      <div className="glass-page-bg flex flex-col min-h-screen text-slate-900">
        <Header />
        <main className="flex-1 flex items-center justify-center p-6">
          <div className="text-center space-y-3 bg-white p-8 rounded-2xl border border-slate-200 shadow-sm max-w-md w-full">
            <Activity className="h-10 w-10 text-blue-600 animate-spin mx-auto" />
            <h3 className="font-semibold text-slate-800 text-base">{tr("Loading Academic Analytics")}</h3>
            <p className="text-xs text-slate-500">
              {tr("Aggregating attendance records, spider radar baselines, and assessment metrics...")}</p>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  // No exam recorded for this class yet (or it failed to load): explain and offer next steps
  // instead of rendering nothing.
  if (!data) {
    return (
      <div className="glass-page-bg flex flex-col min-h-screen">
        <Header />
        <main className="flex-1 py-6 md:py-8">
          <div className="edu-container">
            <Card className="glass-card border-0 max-w-xl mx-auto text-center">
              <CardHeader>
                <BarChart3 className="h-10 w-10 text-edu-blue mx-auto mb-2" />
                <CardTitle className="text-xl">{tr("No Exam Records Found")}</CardTitle>
                <CardDescription>{tr("Enter marks for this class in the marksheet to see its analytics here.")}</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {availableClasses.length > 0 && (
                  <select
                    value={selectedClassId}
                    onChange={(e) => {
                      setSelectedClassId(e.target.value);
                      setSearchParams({ classId: e.target.value });
                    }}
                    aria-label={tr("Choose Class")}
                    className="w-full h-10 rounded-md border border-input bg-white px-3 text-sm"
                  >
                    {availableClasses.map((c) => (
                      <option key={c.classId} value={c.classId}>
                        {tr("Class")} {c.className}{c.section ? `-${c.section}` : ''} {c.subject ? `· ${c.subject}` : ''}
                      </option>
                    ))}
                  </select>
                )}
                <div className="flex flex-col sm:flex-row gap-2 justify-center">
                  <Button onClick={() => navigate(`/teacher/exam-results${selectedClassId ? `?classId=${selectedClassId}` : ''}`)} className="bg-edu-blue hover:bg-blue-700">
                    {tr("Open Marksheet Manager")}
                  </Button>
                  <Button variant="outline" onClick={() => navigate(localStorage.getItem('userRole') === 'schooladmin' ? '/schooladmin' : '/teacher')}>
                    {tr("Return to Teacher Dashboard")}
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  const { summaryMetrics } = data;

  return (
    <div className="glass-page-bg flex flex-col min-h-screen text-slate-900">
      <Header />

      <main className="flex-1 w-full edu-container py-6 md:py-8">
        {/* Navigation & Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
          <div className="flex items-center gap-3">
            <Button
              variant="outline"
              size="icon"
              onClick={() => navigate('/teacher')}
              className="h-10 w-10 shrink-0 rounded-xl border-slate-200 bg-white hover:bg-slate-100 shadow-xs"
              title={tr("Return to Teacher Dashboard")}
            >
              <ArrowLeft className="h-5 w-5 text-slate-700" />
            </Button>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">
                  {data?.className ? `${tr('Class')} ${data.className}${data.section ? `-${data.section}` : ''}` : selectedClassId}{tr(": Academic Performance & Attendance Analytics")}</h1>
                <Badge variant="outline" className="border-blue-300 text-blue-700 bg-blue-50 font-mono text-xs">
                  {data.totalStudents} {tr(" Students Enrolled")}</Badge>
              </div>
              <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
                {tr("Multi-term longitudinal progress comparisons, subject mastery radar charts, and student performance rosters.")}</p>
            </div>
          </div>

          <div className="flex items-center flex-wrap gap-2.5">
            <Button
              variant="outline"
              onClick={() => navigate(`/teacher/exam-results?classId=${selectedClassId}`)}
              className="gap-2 border-emerald-300 bg-emerald-50 text-emerald-800 hover:bg-emerald-100 rounded-xl text-sm font-semibold shadow-xs h-10 px-4"
            >
              <FileSpreadsheet className="h-4 w-4 text-emerald-700" />
              {tr("Open Marksheet Manager")}</Button>

            <Button
              variant="outline"
              onClick={() => window.print()}
              className="gap-2 rounded-xl text-sm font-semibold border-slate-300 bg-white text-slate-700 hover:bg-slate-100 shadow-xs h-10 px-4"
            >
              <Printer className="h-4 w-4 text-slate-600" />
              {tr("Print Report")}</Button>
          </div>
        </div>

        {/* Assessment Benchmark Selector Bar */}
        <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs mb-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-blue-50 border border-blue-200 flex items-center justify-center text-blue-700 font-bold shrink-0">
              <Layers className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-bold text-slate-900 text-sm">{tr("Active Evaluation Benchmark")}</h3>
                {data.activeExam && (
                  <Badge className="bg-blue-600 text-white font-semibold text-xs py-0.5">
                    {tr(data.activeExam.month || '')} {data.activeExam.academicYear || ''} • {tr("Max:")} {data.activeExam.totalMaxMarks} {tr("marks")}</Badge>
                )}
                {data.activeExam?.status === 'draft' && <Badge variant="outline">{tr("Draft")}</Badge>}
                {isRefreshing && (
                  <Activity className="h-3.5 w-3.5 text-blue-600 animate-spin" />
                )}
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                {tr("Switch assessment terms to recompute class statistics, student mastery polygons, and subject insights")}</p>
            </div>
          </div>

          <div className="flex items-center flex-wrap gap-2.5">
            {/* Class Selector */}
            <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-300 rounded-xl px-2.5 py-1">
              <School className="h-4 w-4 text-blue-600 shrink-0" />
              <select
                value={selectedClassId}
                onChange={(e) => {
                  const newClassId = e.target.value;
                  setSelectedClassId(newClassId);
                  setSearchParams({ classId: newClassId });
                }}
                className="bg-transparent text-xs sm:text-sm font-bold text-slate-800 outline-none cursor-pointer"
              >
                {availableClasses.map((c) => (
                  <option key={c.classId} value={c.classId}>
                    {tr("Class ")}{c.className}{c.section ? `-${c.section}` : ''} {c.subject ? `· ${c.subject}` : ''} • {c.students?.length || 0} {tr(" St.")}</option>
                ))}
              </select>
            </div>

            <span className="text-xs font-semibold text-slate-600 hidden sm:inline">{tr("Assessment:")}</span>
            <Select
              value={selectedExamId || data.activeExam?.examId || ''}
              onValueChange={(val) => {
                setSelectedExamId(val);
                fetchAnalytics(val);
              }}
            >
              <SelectTrigger className="w-full sm:w-64 h-10 rounded-xl text-xs sm:text-sm font-semibold border-slate-300 bg-slate-50 shadow-xs">
                <SelectValue placeholder={tr("Select Assessment Term")} />
              </SelectTrigger>
              <SelectContent>
                {(data.availableExams || []).map((ex) => (
                  <SelectItem key={ex.examId} value={ex.examId} className="text-xs sm:text-sm font-medium">
                    {ex.isMultiSubject ? '🏫 ' : '📝 '} {ex.examName} ({tr(ex.month || '')}{tr(") • Max: ")}{ex.totalMaxMarks}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Executive Statistical KPI Ribbon */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5 mb-7">
          <Card className="bg-white border-slate-200 shadow-xs rounded-xl hover:border-slate-300 transition-all">
            <CardContent className="p-4 sm:p-5">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500 block">
                {tr("Class Academic Avg")}</span>
              <p className="text-3xl font-extrabold font-mono text-blue-700 mt-1.5 tracking-tight">
                {summaryMetrics.averageAcademicScore}%
              </p>
              <span className="text-xs text-slate-500 font-medium block mt-1">{data.activeExam?.month ? tr(data.activeExam.month) : tr("Term")} {tr(" Benchmark")}</span>
            </CardContent>
          </Card>

          <Card className="bg-white border-slate-200 shadow-xs rounded-xl hover:border-slate-300 transition-all">
            <CardContent className="p-4 sm:p-5">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500 block">
                {tr("Average Attendance")}</span>
              <p className="text-3xl font-extrabold font-mono text-emerald-700 mt-1.5 tracking-tight">
                {fmtAttendance(summaryMetrics.averageAttendance)}
              </p>
              <span className="text-xs text-slate-500 font-medium block mt-1">{data.studentProfiles?.[0]?.attendance?.totalDays ? `${data.studentProfiles[0].attendance.totalDays} ${tr('School Working Days')}` : tr('No attendance recorded')}</span>
            </CardContent>
          </Card>

          <Card className="bg-white border-slate-200 shadow-xs rounded-xl hover:border-slate-300 transition-all">
            <CardContent className="p-4 sm:p-5">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500 block">
                {tr("Benchmark Cleared")}</span>
              <p className="text-3xl font-extrabold font-mono text-emerald-700 mt-1.5 tracking-tight">
                {data.totalStudents - summaryMetrics.atRiskStudentsCount} <span className="text-sm font-normal text-slate-400">/ {data.totalStudents}</span>
              </p>
              <span className="text-xs text-emerald-700 font-semibold block mt-1">
                {Math.round(((data.totalStudents - summaryMetrics.atRiskStudentsCount) / data.totalStudents) * 100)}{tr("% passing rate")}</span>
            </CardContent>
          </Card>

          <Card className="bg-white border-slate-200 shadow-xs rounded-xl hover:border-slate-300 transition-all">
            <CardContent className="p-4 sm:p-5">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500 block">
                {tr("Action Needed")}</span>
              <p className="text-3xl font-extrabold font-mono text-amber-600 mt-1.5 tracking-tight">
                {summaryMetrics.atRiskStudentsCount}
              </p>
              <span className="text-xs text-amber-700 font-semibold block mt-1">
                {tr("Below 33% benchmark")}</span>
            </CardContent>
          </Card>

          <Card className="bg-white border-slate-200 shadow-xs rounded-xl hover:border-slate-300 transition-all">
            <CardContent className="p-4 sm:p-5">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500 block">
                {tr("Attendance <75%")}</span>
              <p className="text-3xl font-extrabold font-mono text-rose-600 mt-1.5 tracking-tight">
                {summaryMetrics.criticalAttendanceCount}
              </p>
              <span className="text-xs text-rose-600 font-semibold block mt-1">
                {tr("State Board Threshold")}</span>
            </CardContent>
          </Card>

          <Card className="bg-white border-slate-200 shadow-xs rounded-xl hover:border-slate-300 transition-all">
            <CardContent className="p-4 sm:p-5">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500 block">
                {tr("1st Division (≥60%)")}</span>
              <p className="text-3xl font-extrabold font-mono text-blue-700 mt-1.5 tracking-tight">
                {summaryMetrics.distinctionCount}
              </p>
              <span className="text-xs text-slate-500 font-medium block mt-1">
                {Math.round((summaryMetrics.distinctionCount / data.totalStudents) * 100)}{tr("% of total cohort")}</span>
            </CardContent>
          </Card>
        </div>

        {/* SECTION 1: SPIDER / RADAR CHARTS (CLASS VS INDIVIDUAL STUDENT) */}
        <div id="student-radar-section" className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-9">
          {/* Card A: Whole Class Subject Competency Radar */}
          <Card className="bg-white border-slate-200 shadow-sm rounded-2xl p-5 sm:p-6">
            <div className="flex items-center justify-between mb-3">
              <div>
                <CardTitle className="text-lg font-bold flex items-center gap-2 text-slate-900">
                  <Compass className="h-5 w-5 text-blue-700" />
                  {data?.className ? `${tr('Class')} ${data.className}${data.section ? `-${data.section}` : ''}` : selectedClassId} {tr(" Mastery Spider (Whole Class)")}</CardTitle>
                <CardDescription className="text-xs sm:text-sm text-slate-500 mt-0.5">
                  {tr("Equiangular competency polygon across all ")}{data.classAverageSpider?.length || 5} {tr(" evaluated subjects")}</CardDescription>
              </div>
              <Badge variant="outline" className="text-xs font-mono border-slate-300 text-slate-700 bg-slate-50 font-semibold px-2.5 py-0.5">
                N = {data.totalStudents || data.studentProfiles?.length || 0} {tr(" Students")}</Badge>
            </div>

            <div className="h-80 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <RadarChart data={data.classAverageSpider}>
                  <PolarGrid stroke="#cbd5e1" strokeDasharray="3 3" />
                  <PolarAngleAxis dataKey="subject" tickFormatter={(v: string) => tr(v)} tick={{ fill: '#334155', fontSize: 12, fontWeight: 700 }} />
                  <PolarRadiusAxis angle={30} domain={[0, 100]} tick={{ fill: '#64748b', fontSize: 11 }} />
                  <Radar
                    name={tr("Class Average %")}
                    dataKey="classAverage"
                    stroke="#1e40af"
                    strokeWidth={2.5}
                    fill="#3b82f6"
                    fillOpacity={0.45}
                    isAnimationActive={false}
                  />
                  <RechartsTooltip
                    formatter={(val: any) => [`${val}%`, 'Class Average']}
                    contentStyle={{ borderRadius: '12px', fontSize: '13px', border: '1px solid #cbd5e1', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                  />
                </RadarChart>
              </ResponsiveContainer>
            </div>

            {(() => {
              const spiderPoints = [...(data.classAverageSpider || [])].sort((a, b) => b.classAverage - a.classAverage);
              const strongestSpider = spiderPoints[0];
              const medianSpider = spiderPoints[Math.floor(spiderPoints.length / 2)];
              const weakestSpider = spiderPoints[spiderPoints.length - 1];
              return (
                <div className="grid grid-cols-3 gap-2.5 mt-3 pt-3 border-t border-slate-100 text-xs sm:text-sm">
                  <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-center">
                    <span className="text-xs text-slate-600 font-bold block uppercase tracking-wider">{tr("Strongest Subject")}</span>
                    <span className="font-bold text-emerald-800 text-sm mt-0.5 block truncate" title={tr(strongestSpider?.subject || '')}>
                      {strongestSpider ? `${tr(strongestSpider.subject || '')} (${strongestSpider.classAverage}%)` : '—'}
                    </span>
                  </div>
                  <div className="p-2.5 rounded-xl bg-blue-50 border border-blue-200 text-center">
                    <span className="text-xs text-slate-600 font-bold block uppercase tracking-wider">{tr("Median Subject")}</span>
                    <span className="font-bold text-blue-800 text-sm mt-0.5 block truncate" title={tr(medianSpider?.subject || '')}>
                      {medianSpider ? `${tr(medianSpider.subject || '')} (${medianSpider.classAverage}%)` : '—'}
                    </span>
                  </div>
                  <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-center">
                    <span className="text-xs text-slate-600 font-bold block uppercase tracking-wider">{tr("Lowest Average Subject")}</span>
                    <span className="font-bold text-rose-800 text-sm mt-0.5 block truncate" title={tr(weakestSpider?.subject || '')}>
                      {weakestSpider ? `${tr(weakestSpider.subject || '')} (${weakestSpider.classAverage}%)` : '—'}
                    </span>
                  </div>
                </div>
              );
            })()}
          </Card>

          {/* Card B: Individual Student Spider Radar vs Class Average */}
          <Card className="bg-white border-slate-200 shadow-sm rounded-2xl p-5 sm:p-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 mb-3">
              <div>
                <CardTitle className="text-lg font-bold flex items-center gap-2 text-slate-900">
                  <Zap className="h-5 w-5 text-amber-600" />
                  {tr("Student Mastery Spider vs Class Benchmark")}</CardTitle>
                <CardDescription className="text-xs sm:text-sm text-slate-500 mt-0.5">
                  {tr("Select student to overlay their polygon against class baseline")}</CardDescription>
              </div>

              {/* Student Dropdown Selector */}
              <Select value={selectedRollNo} onValueChange={setSelectedRollNo}>
                <SelectTrigger className="w-64 h-10 rounded-xl text-xs sm:text-sm font-semibold border-slate-300 bg-white shadow-sm">
                  <SelectValue placeholder={tr("Select Student")} />
                </SelectTrigger>
                <SelectContent className="max-h-64">
                  {data.studentProfiles.map((s) => (
                    <SelectItem key={s.rollNo} value={s.rollNo} className="text-xs sm:text-sm font-medium">
                      {s.rollNo} • {s.studentName} ({s.currentPerformance.percentage}%)
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {selectedStudent && (
              <>
                <div className="h-80 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <RadarChart data={selectedStudent.spiderChartData}>
                      <PolarGrid stroke="#cbd5e1" strokeDasharray="3 3" />
                      <PolarAngleAxis dataKey="subject" tickFormatter={(v: string) => tr(v)} tick={{ fill: '#334155', fontSize: 12, fontWeight: 700 }} />
                      <PolarRadiusAxis angle={30} domain={[0, 100]} tick={{ fill: '#64748b', fontSize: 11 }} />
                      <Radar
                        name={tr("Student Mastery %")}
                        dataKey="studentScore"
                        stroke="#2563eb"
                        strokeWidth={2.5}
                        fill="#3b82f6"
                        fillOpacity={0.5}
                        isAnimationActive={false}
                      />
                      <Radar
                        name={tr("Class Average %")}
                        dataKey="classAverage"
                        stroke="#64748b"
                        strokeWidth={1.5}
                        strokeDasharray="4 4"
                        fill="#94a3b8"
                        fillOpacity={0.15}
                        isAnimationActive={false}
                      />
                      <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '8px' }} />
                      <RechartsTooltip
                        formatter={(val: any, name: any) => [`${val}%`, name]}
                        contentStyle={{ borderRadius: '12px', fontSize: '13px', border: '1px solid #cbd5e1', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                      />
                    </RadarChart>
                  </ResponsiveContainer>
                </div>

                {/* Selected Student Diagnostics Bar */}
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 mt-3 space-y-3 text-xs sm:text-sm">
                  <div className="flex flex-wrap items-center justify-between gap-2.5">
                    <div className="flex items-center gap-2.5">
                      <span className="font-bold text-slate-900 text-base">
                        {selectedStudent.studentName}
                      </span>
                      <Badge variant="outline" className="font-mono text-xs font-bold border-slate-300 px-2 py-0.5">
                        {tr("Roll: ")}{selectedStudent.rollNo}
                      </Badge>
                      <Badge
                        className={`text-xs font-bold px-2.5 py-0.5 border-0 ${
                          selectedStudent.currentPerformance.result === 'PASS'
                            ? 'bg-emerald-700 text-white'
                            : 'bg-rose-700 text-white'
                        }`}
                      >
                        {selectedStudent.currentPerformance.result} ({selectedStudent.currentPerformance.percentage}%)
                      </Badge>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="text-slate-600 font-medium">{tr("Attendance:")}{selectedStudent?.attendance?.totalDays ? ` (${selectedStudent.attendance.totalDays} ${tr('days')})` : ''}</span>
                      <span
                        className={`font-bold font-mono text-sm ${
                          isLowAttendance(selectedStudent?.attendance?.attendanceRate)
                            ? 'text-rose-600'
                            : 'text-emerald-700'
                        }`}
                      >
                        {fmtAttendance(selectedStudent?.attendance?.attendanceRate)}
                      </span>
                      <span className="text-xs text-slate-500 font-medium">
                        ({selectedStudent?.attendance?.absentDays ?? 0} {tr(" days absent)")}</span>
                    </div>
                  </div>

                  {/* Lowest Scoring Subject Metric */}
                  <div className="p-3.5 rounded-xl bg-slate-100 border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <Target className="h-5 w-5 text-slate-700 flex-shrink-0" />
                      <div>
                        <span className="text-xs font-bold text-slate-600 uppercase tracking-wider block">
                          {tr("Lowest Scoring Subject")}</span>
                        <span className="font-bold text-slate-900 text-sm sm:text-base mt-0.5 block">
                          {selectedStudent.weakestSubject?.name || tr("All Subjects")}: {selectedStudent.weakestSubject?.marks ?? 0} / {selectedStudent.weakestSubject?.max || data.activeExam?.maxMarksPerSubject || 50} ({selectedStudent.weakestSubject?.pct ?? 0}%)
                        </span>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant="outline" className={`font-mono text-xs font-bold px-2.5 py-0.5 ${(selectedStudent.weakestSubject?.pct ?? 100) < 33 ? 'border-amber-400 text-amber-800 bg-amber-50' : 'border-slate-300 text-slate-700 bg-white'}`}>
                        {(selectedStudent.weakestSubject?.pct ?? 100) < 33 ? 'Score < 33%' : tr("Score ≥ 33%")}
                      </Badge>
                    </div>
                  </div>
                </div>
              </>
            )}
          </Card>
        </div>

        {/* SECTION 1.5: LONGITUDINAL MULTI-TERM PROGRESSION (JULY -> AUG -> SEPT QUARTERLY) */}
        {data.termProgression && data.termProgression.length > 0 && (
          <Card className="bg-white border-slate-200 shadow-sm rounded-2xl p-5 sm:p-6 mb-9">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
              <div>
                <div className="flex items-center gap-2">
                  <TrendingUp className="h-5 w-5 text-blue-700" />
                  <CardTitle className="text-lg font-bold text-slate-900">
                    {tr("Longitudinal Multi-Term Academic Progression (July → Aug → Sept Quarterly)")}</CardTitle>
                  <Badge className="bg-blue-100 text-blue-800 border-blue-200 text-xs font-semibold">
                    {tr("Excel Longitudinal Cohort")}</Badge>
                </div>
                <CardDescription className="text-xs sm:text-sm text-slate-500 mt-0.5">
                  {tr("Term-over-term comparative trajectory across this class's recorded examinations")}</CardDescription>
              </div>

              <div className="flex items-center gap-4 text-xs font-semibold">
                <span className="flex items-center gap-1.5 text-slate-700">
                  <span className="h-3 w-3 rounded-sm bg-blue-600 inline-block" /> {tr(" Class Academic Avg (%)")}</span>
                <span className="flex items-center gap-1.5 text-slate-700">
                  <span className="h-3 w-3 rounded-full bg-emerald-600 inline-block" /> {tr(" Board Pass Rate (%)")}</span>
              </div>
            </div>

            {/* Progression Milestone Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5 mb-5">
              {data.termProgression.slice(0, 3).map((term, idx) => (
                <div
                  key={term.examId}
                  className={`p-4 rounded-xl border transition-all ${
                    term.examId === selectedExamId
                      ? 'bg-blue-50/70 border-blue-400 ring-2 ring-blue-500/20 shadow-sm'
                      : 'bg-slate-50/60 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-bold text-sm text-slate-900">
                      {idx === 0 ? tr("🏁 Milestone 1") : idx === 1 ? tr("📈 Milestone 2") : tr("🎯 Milestone 3")}: {tr(term.month || '')} {term.academicYear || ''}
                    </span>
                    <Badge variant="outline" className="font-mono text-xs font-bold border-slate-300">
                      {tr("Max: ")}{term.totalMaxMarks} M
                    </Badge>
                  </div>
                  <div className="grid grid-cols-2 gap-2 mt-2 pt-2 border-t border-slate-200/80 text-xs">
                    <div>
                      <span className="text-slate-500 block">{tr("Class Average")}</span>
                      <span className="font-bold font-mono text-base text-blue-700">
                        {term.classAveragePercentage}%
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-500 block">{tr("Board Pass Rate")}</span>
                      <span className={`font-bold font-mono text-base ${term.passRate >= 70 ? 'text-emerald-700' : 'text-amber-600'}`}>
                        {term.passRate}%
                      </span>
                    </div>
                  </div>
                  <div className="mt-2.5 text-[11px] text-slate-600 flex items-center justify-between font-medium">
                    <span>{tr("Passed: ")}<b className="text-emerald-700">{term.passed}</b></span>
                    <span>{tr("Action Needed: ")}<b className="text-amber-700">{term.failed}</b></span>
                    <span className="text-slate-400">{tr("Total: ")}{term.enrolled}</span>
                  </div>
                </div>
              ))}
            </div>

            {/* Recharts Longitudinal Progression Chart */}
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart data={data.termProgression} margin={{ top: 10, right: 20, left: 0, bottom: 10 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis
                    dataKey="month"
                    tick={{ fill: '#334155', fontSize: 12, fontWeight: 600 }}
                  />
                  <YAxis
                    domain={[0, 100]}
                    unit="%"
                    tick={{ fill: '#64748b', fontSize: 12 }}
                  />
                  <RechartsTooltip
                    formatter={(val: any, name: any) => [`${val}%`, name]}
                    contentStyle={{ borderRadius: '12px', fontSize: '13px', border: '1px solid #cbd5e1', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                  />
                  <Bar
                    dataKey="classAveragePercentage"
                    name="Class Average Score %"
                    fill="#3b82f6"
                    radius={[6, 6, 0, 0]}
                    isAnimationActive={false}
                  />
                  <Line
                    type="monotone"
                    dataKey="passRate"
                    name="Board Pass Rate %"
                    stroke="#059669"
                    strokeWidth={3}
                    dot={{ r: 5, fill: '#059669', stroke: '#ffffff', strokeWidth: 2 }}
                    isAnimationActive={false}
                  />
                </ComposedChart>
              </ResponsiveContainer>
            </div>
          </Card>
        )}

        {/* SECTION 3: SUBJECT BREAKDOWN & STUDENT SUPPORT ROSTER */}
        <div className="mb-9">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
            <div>
              <h2 className="text-xl font-bold flex items-center gap-2 text-slate-900">
                <BookOpen className="h-5 w-5 text-blue-700" />
                {tr("Subject Performance & Student Support Roster")}</h2>
              <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                {tr("Select any subject to view students needing reinforcement or targeted learning support")}</p>
            </div>
          </div>

          {/* Subject Metric Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5 mb-5">
            {data.subjectInsights.map((sub) => {
              const isSelected = sub.key === activeSubjectKey;
              const isBottleneck = sub.passRate < 70;
              const weakCount = sub.weakCount ?? (sub.weakStudentsList?.length ?? 0);

              return (
                <button
                  key={sub.key}
                  type="button"
                  onClick={() => setActiveSubjectKey(sub.key)}
                  className={`text-left p-3.5 rounded-xl border transition-all cursor-pointer shadow-sm ${
                    isSelected
                      ? 'border-blue-600 bg-blue-50/70 shadow-md ring-2 ring-blue-500/20'
                      : isBottleneck
                      ? 'border-amber-300 bg-white hover:border-amber-400 hover:shadow-md'
                      : 'border-slate-200 bg-white hover:border-slate-300 hover:shadow-md'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="font-bold text-sm text-slate-900 truncate">{tr(sub.name || '')}</span>
                    <Badge
                      className={`text-xs px-2 py-0.5 font-bold font-mono ${
                        sub.passRate >= 85
                          ? 'bg-emerald-700 text-white'
                          : sub.passRate >= 70
                          ? 'bg-blue-700 text-white'
                          : 'bg-amber-600 text-white'
                      }`}
                    >
                      {sub.passRate}%
                    </Badge>
                  </div>
                  <div className="text-xs text-slate-600 font-mono">
                    {tr("Avg: ")}<b className="text-slate-900">{sub.avgScore}</b> / {sub.maxMarks}
                  </div>
                  <div className="mt-2.5 pt-2 border-t border-slate-100 flex items-center justify-between">
                    <span className="text-xs text-slate-500 font-medium">{tr("Focus List:")}</span>
                    <span
                      className={`text-xs font-bold font-mono px-2 py-0.5 rounded-md ${
                        weakCount > 0 ? 'bg-amber-100 text-amber-900 border border-amber-200' : 'bg-emerald-100 text-emerald-800'
                      }`}
                    >
                      {weakCount} {tr(" students")}</span>
                  </div>
                </button>
              );
            })}
          </div>

          {/* ACTIVE SUBJECT WEAK STUDENTS ROSTER TABLE */}
          {activeSubjectInsight && (
            <Card className="bg-white border-slate-200 shadow-sm rounded-2xl overflow-hidden">
              <CardHeader className="p-4 sm:p-5 border-b border-slate-100 bg-slate-50/80">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-3.5">
                  <div>
                    <div className="flex items-center gap-2.5">
                      <h3 className="font-bold text-slate-900 text-lg flex items-center gap-2">
                        <Sparkles className="h-5 w-5 text-amber-600" />
                        {tr(activeSubjectInsight.name || '')} {tr(" — Student Support & Growth Roster (")}{filteredWeakStudents.length} {tr(" Students)")}</h3>
                      <Badge variant="outline" className="text-xs font-mono font-semibold border-slate-300 px-2.5 py-0.5">
                        {tr("Passing: ")}{activeSubjectInsight.passMarks} / {activeSubjectInsight.maxMarks} {tr(" marks")}</Badge>
                    </div>
                    <p className="text-xs sm:text-sm text-slate-600 mt-1">
                      {tr("Teacher: ")}<b>{activeSubjectInsight.teacher || tr("Assigned Faculty")}</b> {tr(" • Class Average: ")}<b>{activeSubjectInsight.avgScore}/{activeSubjectInsight.maxMarks} ({activeSubjectInsight.avgPercentage}%)</b>
                    </p>
                  </div>

                  <div className="flex items-center flex-wrap gap-2.5">
                    {/* Filter Toggle: All Weak vs Action Needed */}
                    <div className="flex rounded-lg border border-slate-200 bg-white p-0.5 text-xs shadow-sm">
                      <button
                        type="button"
                        onClick={() => setWeakSubjectFilter('all')}
                        className={`px-3 py-1.5 rounded-md font-semibold transition-colors cursor-pointer ${
                          weakSubjectFilter === 'all'
                            ? 'bg-blue-600 text-white shadow-xs'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        {tr("All Support Needed (")}{activeSubjectInsight.weakStudentsList?.length || 0})
                      </button>
                      <button
                        type="button"
                        onClick={() => setWeakSubjectFilter('failing')}
                        className={`px-3 py-1.5 rounded-md font-semibold transition-colors cursor-pointer ${
                          weakSubjectFilter === 'failing'
                            ? 'bg-amber-600 text-white shadow-xs'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        {tr("Action Needed (")}{activeSubjectInsight.failedStudentList?.length || 0})
                      </button>
                    </div>

                    {/* Search inside weak list */}
                    <div className="relative w-48">
                      <Search className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                      <Input
                        placeholder={tr("Search student...")}
                        value={subjectSearchQuery}
                        onChange={(e) => setSubjectSearchQuery(e.target.value)}
                        className="pl-9 h-9 rounded-lg text-xs sm:text-sm border-slate-300 shadow-sm"
                      />
                    </div>

                    {/* CSV Export Button */}
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleExportWeakStudentsCSV(activeSubjectInsight)}
                      className="h-9 gap-2 text-xs font-semibold rounded-lg border-slate-300 text-slate-700 hover:bg-slate-100 shadow-sm px-3.5"
                    >
                      <Download className="h-4 w-4 text-blue-600" />
                      {tr("Export CSV")}</Button>
                  </div>
                </div>
              </CardHeader>

              {filteredWeakStudents.length === 0 ? (
                <div className="p-10 text-center text-slate-500 space-y-2.5">
                  <CheckCircle2 className="h-9 w-9 text-emerald-600 mx-auto" />
                  <p className="font-bold text-base text-slate-800">
                    {tr("No weak students found in ")}{tr(activeSubjectInsight.name || '')}!
                  </p>
                  <p className="text-xs sm:text-sm text-slate-500">
                    {tr("All students scored above passing and foundational competency thresholds in this subject.")}</p>
                </div>
              ) : (
                <div className="overflow-x-auto max-h-[520px] rounded-b-2xl border-t border-slate-200 relative">
                  <table className="w-full text-left text-sm border-separate border-spacing-0">
                    <thead className="sticky top-0 z-20 shadow-sm">
                      <tr>
                        <th className="sticky top-0 z-20 bg-slate-100 text-slate-800 font-bold uppercase tracking-wider text-xs py-3 px-3 border-b-2 border-slate-300 w-20 text-center">
                          {tr("Roll No")}</th>
                        <th className="sticky top-0 z-20 bg-slate-100 text-slate-800 font-bold uppercase tracking-wider text-xs py-3 px-3 border-b-2 border-slate-300 min-w-[140px]">
                          {tr("Student Name")}</th>
                        <th className="sticky top-0 z-20 bg-slate-100 text-slate-800 font-bold uppercase tracking-wider text-xs py-3 px-2 border-b-2 border-slate-300 text-center w-20">
                          {tr("Stream")}</th>
                        <th className="sticky top-0 z-20 bg-slate-100 text-slate-800 font-bold uppercase tracking-wider text-xs py-3 px-2 border-b-2 border-slate-300 text-center w-24">
                          {tr("Score / Max")}</th>
                        <th className="sticky top-0 z-20 bg-slate-100 text-slate-800 font-bold uppercase tracking-wider text-xs py-3 px-2 border-b-2 border-slate-300 text-center w-24">
                          {tr("Status")}</th>
                        <th className="sticky top-0 z-20 bg-slate-100 text-slate-800 font-bold uppercase tracking-wider text-xs py-3 px-2 border-b-2 border-slate-300 text-center w-28">
                          {tr("Deficit to Pass")}</th>
                        <th className="sticky top-0 z-20 bg-slate-100 text-slate-800 font-bold uppercase tracking-wider text-xs py-3 px-2 border-b-2 border-slate-300 text-center w-20">
                          {tr("vs Class Avg")}</th>
                        <th className="sticky top-0 z-20 bg-slate-100 text-slate-800 font-bold uppercase tracking-wider text-xs py-3 px-2 border-b-2 border-slate-300 text-center w-28">
                          {tr("Attendance (")}{data.studentProfiles?.[0]?.attendance?.totalDays || 186}D)
                        </th>
                        <th className="sticky top-0 z-20 bg-slate-100 text-slate-800 font-bold uppercase tracking-wider text-xs py-3 px-2 border-b-2 border-slate-300 text-center w-20">
                          {tr("Actions")}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 font-medium bg-white">
                      {filteredWeakStudents.map((st) => {
                        const isCriticalAtt = isLowAttendance(st.attendanceRate);

                        return (
                          <tr
                            key={st.rollNo}
                            className={`hover:bg-slate-50 transition-colors ${
                              st.isFailing ? 'bg-amber-50/25' : ''
                            }`}
                          >
                            <td className="py-2.5 px-2 text-center font-mono text-slate-800 font-bold text-xs border-b border-slate-100">
                              {st.rollNo}
                            </td>
                            <td className="py-2.5 px-3 font-bold text-slate-900 text-xs border-b border-slate-100 truncate max-w-[160px]">
                              {st.studentName}
                            </td>
                            <td className="py-2.5 px-2 text-center border-b border-slate-100">
                              <span className="text-[11px] px-2 py-0.5 rounded bg-slate-100 font-semibold text-slate-700">
                                {st.stream || tr("General")}
                              </span>
                            </td>
                            <td className="py-2.5 px-2 text-center border-b border-slate-100 font-mono">
                              <span
                                className={`font-extrabold text-xs ${
                                  st.isFailing ? 'text-amber-700' : 'text-slate-800'
                                }`}
                              >
                                {st.marks} / {st.maxMarks}
                              </span>
                              <span className="text-[10px] text-slate-500 block">
                                ({st.percentage}%)
                              </span>
                            </td>
                            <td className="py-2.5 px-2 text-center border-b border-slate-100">
                              <Badge
                                className={`text-[10px] font-bold px-2 py-0.5 tracking-tight border-0 whitespace-nowrap ${
                                  st.isFailing
                                    ? 'bg-amber-600 text-white'
                                    : 'bg-slate-700 text-white'
                                }`}
                              >
                                {st.isFailing ? tr("Action Needed") : tr("Growth Area")}
                              </Badge>
                            </td>
                            <td className="py-2.5 px-2 text-center font-mono border-b border-slate-100">
                              {st.gapFromPass > 0 ? (
                                <span className="text-amber-700 font-bold text-xs">
                                  +{st.gapFromPass} {tr(" to pass")}</span>
                              ) : (
                                <span className="text-emerald-700 text-xs font-semibold">{tr("Proficient")}</span>
                              )}
                            </td>
                            <td className="py-2.5 px-2 text-center font-mono font-bold text-xs border-b border-slate-100">
                              <span className={st.gapFromClassAvg < 0 ? 'text-rose-600' : 'text-emerald-600'}>
                                {st.gapFromClassAvg > 0 ? `+${st.gapFromClassAvg}%` : `${st.gapFromClassAvg}%`}
                              </span>
                            </td>
                            <td className="py-2.5 px-2 text-center border-b border-slate-100">
                              <span
                                className={`font-mono font-bold text-xs ${
                                  isCriticalAtt ? 'text-rose-600' : 'text-slate-800'
                                }`}
                              >
                                {fmtAttendance(st.attendanceRate)}
                              </span>
                              <span className="text-[10px] text-slate-500 block">
                                {st.absentDays} {tr(" days abs.")}</span>
                            </td>
                            <td className="py-2.5 px-2 text-center border-b border-slate-100">
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => scrollToRadar(st.rollNo)}
                                className="h-7 px-2.5 text-blue-700 hover:text-blue-800 hover:bg-blue-50 text-xs font-semibold rounded-lg"
                                title={tr("Inspect student spider radar")}
                              >
                                {tr("View Radar")}</Button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </Card>
          )}
        </div>

        {/* SECTION 4: STUDENT ACADEMIC & ATTENDANCE REGISTER */}
        <Card className="bg-white border-slate-200 shadow-xs rounded-2xl overflow-hidden mb-12">
          <CardHeader className="p-4 sm:p-5 border-b border-slate-100 bg-slate-50/80">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3.5">
              <div>
                <CardTitle className="text-xl font-bold flex items-center gap-2 text-slate-900">
                  <Users className="h-5 w-5 text-blue-700" />
                  {tr("Student Academic & Attendance Register (")}{filteredStudents.length} {tr(" Students)")}</CardTitle>
                <CardDescription className="text-xs sm:text-sm text-slate-500 mt-0.5">
                  {tr("Individual student attendance records, overall exam scores, and primary focus areas")}</CardDescription>
              </div>

              {/* Filters */}
              <div className="flex items-center flex-wrap gap-2.5">
                <div className="relative w-52">
                  <Search className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <Input
                    placeholder={tr("Search name/roll...")}
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-9 h-9 rounded-xl text-xs sm:text-sm border-slate-300 shadow-xs"
                  />
                </div>

                <Select value={streamFilter} onValueChange={setStreamFilter}>
                  <SelectTrigger className="w-36 h-9 rounded-xl text-xs sm:text-sm font-semibold border-slate-300 shadow-xs">
                    <SelectValue placeholder={tr("Stream")} />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">{tr("All Streams")}</SelectItem>
                    <SelectItem value="Maths">{tr("PCM (Maths)")}</SelectItem>
                    <SelectItem value="Biology">{tr("PCB (Biology)")}</SelectItem>
                  </SelectContent>
                </Select>

                <Select value={riskFilter} onValueChange={setRiskFilter}>
                  <SelectTrigger className="w-40 h-9 rounded-xl text-xs sm:text-sm font-semibold border-slate-300 shadow-xs">
                    <SelectValue placeholder={tr("Risk Filter")} />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">{tr("All Tiers")}</SelectItem>
                    <SelectItem value="critical">{tr("Action Needed Only")}</SelectItem>
                    <SelectItem value="attendance">{tr("Attendance <75%")}</SelectItem>
                    <SelectItem value="distinction">{tr("1st Div Only")}</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </CardHeader>

          <div className="overflow-x-auto max-h-[580px] rounded-b-2xl border-t border-slate-200 relative">
            <table className="w-full text-left text-sm border-separate border-spacing-0">
              <thead className="sticky top-0 z-20 shadow-xs">
                <tr>
                  <th className="sticky top-0 z-20 bg-slate-100 text-slate-800 font-bold uppercase tracking-wider text-xs py-3 px-2 border-b-2 border-slate-300 w-16 text-center">
                    {tr("Roll No")}</th>
                  <th className="sticky top-0 z-20 bg-slate-100 text-slate-800 font-bold uppercase tracking-wider text-xs py-3 px-3 border-b-2 border-slate-300 min-w-[140px]">
                    {tr("Student Name")}</th>
                  <th className="sticky top-0 z-20 bg-slate-100 text-slate-800 font-bold uppercase tracking-wider text-xs py-3 px-2 border-b-2 border-slate-300 text-center w-20">
                    {tr("Stream")}</th>
                  <th className="sticky top-0 z-20 bg-slate-100 text-slate-800 font-bold uppercase tracking-wider text-xs py-3 px-3 border-b-2 border-slate-300 text-center w-36">
                    {tr("Attendance (")}{data.studentProfiles?.[0]?.attendance?.totalDays || 186} {tr(" Days)")}</th>
                  <th className="sticky top-0 z-20 bg-slate-100 text-slate-800 font-bold uppercase tracking-wider text-xs py-3 px-2 border-b-2 border-slate-300 text-center w-20">
                    {tr("Score (%)")}</th>
                  <th className="sticky top-0 z-20 bg-slate-100 text-slate-800 font-bold uppercase tracking-wider text-xs py-3 px-2 border-b-2 border-slate-300 text-center w-24">
                    {tr("Result")}</th>
                  <th className="sticky top-0 z-20 bg-slate-100 text-slate-800 font-bold uppercase tracking-wider text-xs py-3 px-3 border-b-2 border-slate-300 min-w-[170px]">
                    {tr("Priority Focus Subject")}</th>
                  <th className="sticky top-0 z-20 bg-slate-100 text-slate-800 font-bold uppercase tracking-wider text-xs py-3 px-2 border-b-2 border-slate-300 text-center w-28">
                    {tr("Pass Deficit")}</th>
                  <th className="sticky top-0 z-20 bg-slate-100 text-slate-800 font-bold uppercase tracking-wider text-xs py-3 px-2 border-b-2 border-slate-300 text-center w-20">
                    {tr("Actions")}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-medium bg-white">
                {filteredStudents.map((st) => {
                  const isCriticalAtt = isLowAttendance(st.attendance.attendanceRate);
                  const isFail = st.currentPerformance.result === 'FAIL';
                  const deficit = st.counselingDossier?.totalPassDeficitMarks || 0;

                  return (
                    <tr
                      key={st.rollNo}
                      className={`hover:bg-slate-50 transition-colors ${
                        st.rollNo === selectedRollNo
                          ? 'bg-blue-50/80'
                          : isFail
                          ? 'bg-amber-50/25'
                          : ''
                      }`}
                    >
                      <td className="py-2.5 px-2 text-center font-mono text-slate-800 font-bold text-xs border-b border-slate-100">
                        {st.rollNo}
                      </td>
                      <td className="py-2.5 px-3 font-bold text-slate-900 text-xs border-b border-slate-100 truncate max-w-[160px]">
                        {st.studentName}
                      </td>
                      <td className="py-2.5 px-2 text-center border-b border-slate-100">
                        <span className="text-[11px] px-2 py-0.5 rounded bg-slate-100 font-semibold text-slate-700">
                          {st.stream || tr("General")}
                        </span>
                      </td>

                      {/* Attendance Bar */}
                      <td className="py-2.5 px-3 text-center border-b border-slate-100">
                        <div className="flex items-center gap-2 justify-center">
                          <Progress
                            value={st.attendance.attendanceRate ?? 0}
                            className="w-14 h-2"
                          />
                          <span
                            className={`font-mono font-bold text-xs ${
                              isCriticalAtt ? 'text-rose-600' : 'text-slate-800'
                            }`}
                          >
                            {fmtAttendance(st.attendance.attendanceRate)}
                          </span>
                        </div>
                      </td>

                      <td className="py-2.5 px-2 text-center font-mono font-extrabold text-xs text-slate-900 border-b border-slate-100">
                        {st.currentPerformance.percentage}%
                      </td>

                      <td className="py-2.5 px-2 text-center border-b border-slate-100">
                        <Badge
                          className={`text-[10px] font-bold px-2 py-0.5 tracking-tight border-0 whitespace-nowrap ${
                            st.currentPerformance.result === 'PASS'
                              ? 'bg-emerald-700 text-white'
                              : 'bg-amber-600 text-white'
                          }`}
                        >
                          {st.currentPerformance.result === 'PASS' ? tr("Passed") : tr("Action Needed")}
                        </Badge>
                      </td>

                      {/* Weakest Subject */}
                      <td className="py-2.5 px-3 border-b border-slate-100">
                        <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-lg bg-amber-50 border border-amber-200 text-amber-900">
                          <AlertOctagon className="h-3.5 w-3.5 text-amber-600 shrink-0" />
                          <span className="font-bold text-xs">{tr(st.weakestSubject?.name || '')}</span>
                          <span className="font-mono text-[11px] font-semibold text-amber-800">
                            {st.weakestSubject ? `${st.weakestSubject.marks}/${st.weakestSubject.max} (${st.weakestSubject.pct}%)` : '—'}
                          </span>
                        </div>
                      </td>

                      {/* Pass Deficit Marks */}
                      <td className="py-2.5 px-2 text-center border-b border-slate-100">
                        {deficit > 0 ? (
                          <span className="text-amber-700 font-bold font-mono text-xs">
                            +{deficit} {tr(" to pass")}</span>
                        ) : (
                          <span className="text-emerald-700 font-semibold font-mono text-xs">
                            {tr("Benchmark Cleared")}</span>
                        )}
                      </td>

                      {/* Actions */}
                      <td className="py-2.5 px-2 text-center border-b border-slate-100">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => scrollToRadar(st.rollNo)}
                          className="h-7 px-2.5 text-blue-700 hover:text-blue-800 hover:bg-blue-50 text-xs font-semibold rounded-lg"
                        >
                          {tr("View Radar")}</Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      </main>

      <Footer />
    </div>
  );
};

export default ClassPerformanceAnalyticsPage;
