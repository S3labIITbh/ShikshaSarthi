import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate, useSearchParams, useParams } from 'react-router-dom';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { toast } from '@/components/ui/use-toast';
import {
  ArrowLeft,
  FileSpreadsheet,
  Download,
  Plus,
  Save,
  Search,
  CheckCircle2,
  AlertTriangle,
  Award,
  Users,
  BookOpen,
  Calendar,
  RefreshCw,
  Trash2,
  UserCheck,
  TrendingUp,
  Compass,
  Layers,
  Sparkles,
  HelpCircle,
  BarChart3,
  School,
  GraduationCap,
  ChevronDown,
  ChevronUp,
  Lightbulb,
  UserPlus
} from 'lucide-react';
import axios from 'axios';
import { getStaffScope, classListQuery } from '@/lib/session';
import { tr } from '@/lib/tr';
import { useLanguage } from '@/hooks/useLanguage';

const API_BASE = import.meta.env.VITE_API_URL || '';

interface SchoolClass {
  classId: string;
  className: string;
  section?: string;
  subject: string;
  teacherId?: string;
  schoolId: string;
  stream?: string;
  description?: string;
  students?: string[];
}

interface StudentMarks {
  hindi?: number;
  vocational?: number;
  physics?: number;
  chemistry?: number;
  streamSubject?: number;
  english?: number;
  // null = absent
  [key: string]: number | null | undefined;
}

interface StudentScore {
  sNo: number;
  studentId?: string;
  rollNo: string;
  studentName: string;
  stream: string;
  vocationalTrade: string;
  marks: StudentMarks;
  totalMarks: number;
  percentage: number;
  division: string;
  result: string;
  remarks?: string;
}

interface SubjectItem {
  key: string;
  name: string;
  nameHindi?: string;
  maxMarks: number;
  passMarks?: number;
  teacher?: string;
}

interface SubjectSummary {
  subject: string;
  enrolled: number;
  present: number;
  passed: number;
  passPercentage: number;
  failed: number;
  subjectTeacher: string;
}

interface OverallSummary {
  enrolled: number;
  present: number;
  passed: number;
  passPercentage: number;
  failed: number;
  failedInOne: number;
  failedInTwo: number;
}

interface ExamDoc {
  _id: string;
  examId: string;
  __v?: number;
  schoolId: string;
  classId: string;
  className: string;
  section: string;
  academicYear: string;
  examName: string;
  examType: string;
  subjectScope?: 'all_subjects' | 'single_subject';
  singleSubjectKey?: string;
  month: string;
  maxMarksPerSubject: number;
  totalMaxMarks: number;
  passPercentageThreshold: number;
  subjects: SubjectItem[];
  studentScores: StudentScore[];
  subjectwiseSummary: SubjectSummary[];
  overallSummary: OverallSummary;
  status: string;
}

const UnitTestMarksPage: React.FC = () => {
  useLanguage(); // re-render tr() text when the language is switched
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const [exams, setExams] = useState<ExamDoc[]>([]);
  const [activeExamId, setActiveExamId] = useState<string>('');
  const [currentExam, setCurrentExam] = useState<ExamDoc | null>(null);
  const [scores, setScores] = useState<StudentScore[]>([]);

  const [loading, setLoading] = useState<boolean>(true);
  const [saving, setSaving] = useState<boolean>(false);
  const [isDirty, setIsDirty] = useState<boolean>(false);

  // Assessment roster filter
  const [assessmentFilter, setAssessmentFilter] = useState<'all' | 'term' | 'class_test'>('all');

  // Multi-subject focus filter (e.g. for a subject teacher to focus on just their column)
  const [subjectFocus, setSubjectFocus] = useState<string>('all');

  // Validation errors map: { [rollNo-field]: errorMsg }
  const [validationErrors, setValidationErrors] = useState<Record<string, string>>({});

  // Search & Roster filters
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [streamFilter, setStreamFilter] = useState<string>('all');
  const [resultFilter, setResultFilter] = useState<string>('all');

  // Modals
  const [createModalOpen, setCreateModalOpen] = useState<boolean>(false);
  const [addStudentModalOpen, setAddStudentModalOpen] = useState<boolean>(false);
  const [showQuickGuide, setShowQuickGuide] = useState<boolean>(true);

  // Create Exam Form state (Dual-mode: Single-Subject Class Test vs All-Subjects Term Exam)
  const [createScope, setCreateScope] = useState<'single_subject' | 'all_subjects'>('single_subject');
  const [newSingleSubjectKey, setNewSingleSubjectKey] = useState<string>('physics');
  const [newExamName, setNewExamName] = useState<string>('Physics Class Test 1 (Oct-26)');
  const [newExamType, setNewExamType] = useState<string>('unit_test_3');
  const [newExamMonth, setNewExamMonth] = useState<string>('October');
  const [newMaxMarks, setNewMaxMarks] = useState<number>(25);
  const [newTotalMaxMarks, setNewTotalMaxMarks] = useState<number>(25);
  const [newAcademicYear, setNewAcademicYear] = useState<string>('2026');

  // New Student Form
  const [newRollNo, setNewRollNo] = useState<string>('');
  const [newStudentName, setNewStudentName] = useState<string>('');
  const [newStream, setNewStream] = useState<string>('Maths');
  const [newTrade, setNewTrade] = useState<string>('Media & Entertainment');

  // Multi-Class Management
  const { classId: routeClassId } = useParams<{ classId?: string }>();
  const [availableClasses, setAvailableClasses] = useState<SchoolClass[]>([]);
  const [selectedClassId, setSelectedClassId] = useState<string>(
    routeClassId || searchParams.get('classId') || ''
  );

  const selectedClassDoc = useMemo(() => {
    return availableClasses.find((c) => c.classId === selectedClassId);
  }, [availableClasses, selectedClassId]);

  const isSeniorSecondary = useMemo(() => {
    const name = selectedClassDoc?.className || selectedClassId;
    return /11|12|XI|XII/i.test(name) || !!selectedClassDoc?.stream;
  }, [selectedClassDoc, selectedClassId]);

  // 0. Fetch school classes list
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

  // 1. Fetch available exams list for selected class
  const fetchExams = async (classIdParam?: string) => {
    try {
      setLoading(true);
      const cId = classIdParam !== undefined ? classIdParam : selectedClassId;
      const url = `${API_BASE}/api/exam-results?classId=${encodeURIComponent(cId)}`;
      const res = await axios.get(url);
      if (res.data.success) {
        setExams(res.data.data || []);
        if (res.data.data && res.data.data.length > 0) {
          const queryExamId = searchParams.get('examId');
          const selected = queryExamId && res.data.data.some((e: ExamDoc) => e.examId === queryExamId)
            ? queryExamId
            : res.data.data[0].examId;
          setActiveExamId(selected);
        } else {
          setActiveExamId('');
          setCurrentExam(null);
          setScores([]);
        }
      }
    } catch (err: any) {
      console.error('Failed to fetch exams:', err);
      toast({
        title: tr("Error loading exams"),
        description: err.response?.data?.errors?.join('; ') || err.response?.data?.message || err.message,
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (selectedClassId) {
      fetchExams(selectedClassId);
    }
  }, [selectedClassId]);

  // 2. Fetch specific exam data when activeExamId changes
  useEffect(() => {
    if (!activeExamId) return;
    const fetchExamDetail = async () => {
      try {
        setLoading(true);
        const res = await axios.get(`${API_BASE}/api/exam-results/${activeExamId}`);
        if (res.data.success) {
          setCurrentExam(res.data.data);
          setScores(res.data.data.studentScores || []);
          setIsDirty(false);
          setValidationErrors({});
          setSubjectFocus('all');
          setSearchParams({ examId: activeExamId, classId: selectedClassId });
        }
      } catch (err: any) {
        console.error('Failed to fetch exam details:', err);
        toast({
          title: tr("Error loading exam marksheet"),
          description: err.response?.data?.errors?.join('; ') || err.response?.data?.message || err.message,
          variant: 'destructive',
        });
      } finally {
        setLoading(false);
      }
    };
    fetchExamDetail();
  }, [activeExamId]);

  // Determine if active exam is a Single Subject Class Test
  const isSingleSubject = Boolean(
    currentExam?.subjectScope === 'single_subject' ||
    currentExam?.examType === 'class_test' ||
    (currentExam?.subjects && currentExam.subjects.length === 1)
  );

  const singleSubjectKey = (
    currentExam?.singleSubjectKey ||
    currentExam?.subjects?.[0]?.key ||
    'physics'
  ) as string;

  const singleSubjectName = currentExam?.subjects?.[0]?.name || 'Physics';

  // Standard compulsory board subjects list fallback
  const allSubjectColumns: Array<{ key: string; label: string; teacher: string; maxMarks?: number }> = [
    { key: 'hindi', label: tr("Hindi"), teacher: '' },
    { key: 'vocational', label: tr("Media / Health"), teacher: '' },
    { key: 'physics', label: tr("Physics"), teacher: '' },
    { key: 'chemistry', label: tr("Chemistry"), teacher: '' },
    { key: 'streamSubject', label: tr("Maths / Bio"), teacher: '' },
    { key: 'english', label: tr("English"), teacher: '' },
  ];

  // Dynamic subjects list based on current exam's actual configuration
  const examSubjects = useMemo(() => {
    if (currentExam?.subjects && currentExam.subjects.length > 0) {
      return currentExam.subjects.map((s) => ({
        key: s.key as string,
        label: s.name,
        teacher: s.teacher || 'Faculty Teacher',
        maxMarks: s.maxMarks || currentExam.maxMarksPerSubject || 20,
      }));
    }
    return allSubjectColumns;
  }, [currentExam]);

  // Dynamic columns displayed based on Single Subject Test or Subject Focus Mode
  const displayedColumns = useMemo(() => {
    if (isSingleSubject) {
      return [{
        key: singleSubjectKey,
        label: singleSubjectName,
        teacher: currentExam?.subjects?.[0]?.teacher || 'Subject Teacher',
        maxMarks: currentExam?.totalMaxMarks || currentExam?.maxMarksPerSubject || 20,
      }];
    }
    if (subjectFocus !== 'all') {
      const match = examSubjects.find((c) => c.key === subjectFocus);
      return match ? [match] : examSubjects;
    }
    return examSubjects;
  }, [isSingleSubject, singleSubjectKey, singleSubjectName, currentExam, subjectFocus, examSubjects]);

  // Focused single-subject view: either the exam itself is single-subject, OR teacher selected a specific subject in a term exam
  const isFocusedSingleView = isSingleSubject || subjectFocus !== 'all';
  const activeFocusSubjectKey = (isSingleSubject ? singleSubjectKey : subjectFocus) as string;
  const activeFocusSubjectName = isSingleSubject
    ? singleSubjectName
    : (examSubjects.find((c) => c.key === subjectFocus)?.label || 'Subject');

  // Handle Mark Edit with Live Recalculation & Validation
  const handleMarkChange = (
    rollNo: string,
    field: string,
    valueStr: string
  ) => {
    const val = valueStr === '' ? 0 : Math.max(0, Number(valueStr));
    const maxSubMarks = isSingleSubject
      ? (currentExam?.totalMaxMarks || currentExam?.maxMarksPerSubject || 20)
      : (currentExam?.maxMarksPerSubject || 20);
    const totalMax = currentExam?.totalMaxMarks || (isSingleSubject ? maxSubMarks : 100);
    const passMarks = Math.ceil(maxSubMarks * 0.33);

    // Track validation error if entered score exceeds max marks
    const errorKey = `${rollNo}-${field}`;
    if (val > maxSubMarks) {
      setValidationErrors((prev) => ({
        ...prev,
        [errorKey]: `Exceeds max allowed (${maxSubMarks})`,
      }));
    } else {
      setValidationErrors((prev) => {
        const next = { ...prev };
        delete next[errorKey];
        return next;
      });
    }

    setScores((prev) =>
      prev.map((s) => {
        if (s.rollNo !== rollNo) return s;

        const updatedMarks: StudentMarks = {
          ...s.marks,
          [field]: val,
        };

        // 1. Single Subject Class Test evaluation
        if (isSingleSubject) {
          const totalMarks = val;
          const percentage = maxSubMarks > 0 ? Math.round(((totalMarks / maxSubMarks) * 100) * 100) / 100 : 0;
          const isPass = val >= passMarks && percentage >= 33;
          const result = isPass ? 'PASS' : 'FAIL';
          let division = 'F';
          if (isPass) {
            if (percentage >= 60) division = 'I';
            else if (percentage >= 45) division = 'II';
            else if (percentage >= 33) division = 'III';
          }
          return {
            ...s,
            marks: updatedMarks,
            totalMarks,
            percentage,
            division,
            result,
          };
        }

        // 2. Multi-subject Consolidated Board evaluation (Dynamic across all exam subjects)
        const activeSubjects = currentExam?.subjects && currentExam.subjects.length > 0
          ? currentExam.subjects
          : examSubjects;

        let totalMarks = 0;
        let failedCompulsoryCount = 0;

        // Check if standard 6-subject with vocational & streamSubject (CG State Board formula)
        const hasVocational = activeSubjects.some(sub => sub.key === 'vocational');
        const hasStreamSub = activeSubjects.some(sub => sub.key === 'streamSubject');
        const hasEnglish = activeSubjects.some(sub => sub.key === 'english');

        if (activeSubjects.length === 6 && hasVocational && hasStreamSub && hasEnglish) {
          // Standard Chhattisgarh State Board 5-subject rule (D+E+F+G+H)
          totalMarks =
            (Number(updatedMarks.hindi) || 0) +
            (Number(updatedMarks.vocational) || 0) +
            (Number(updatedMarks.physics) || 0) +
            (Number(updatedMarks.chemistry) || 0) +
            (Number(updatedMarks.streamSubject) || 0);

          const passedCompulsory =
            (Number(updatedMarks.hindi) || 0) >= passMarks &&
            (Number(updatedMarks.vocational) || 0) >= passMarks &&
            (Number(updatedMarks.physics) || 0) >= passMarks &&
            (Number(updatedMarks.chemistry) || 0) >= passMarks &&
            (Number(updatedMarks.streamSubject) || 0) >= passMarks;

          if (!passedCompulsory) failedCompulsoryCount = 1;
        } else {
          // Secondary classes (Class 9/10: Science, Social Science, Maths, Hindi, English) or dynamic subjects
          activeSubjects.forEach(sub => {
            const markVal = Number(updatedMarks[sub.key]) || 0;
            totalMarks += markVal;
            const subPassMarks = sub.passMarks || Math.ceil((sub.maxMarks || maxSubMarks) * 0.33);
            if (markVal < subPassMarks) {
              failedCompulsoryCount++;
            }
          });
        }

        const percentage =
          totalMax > 0
            ? Math.round(((totalMarks / totalMax) * 100) * 100) / 100
            : 0;

        const isPass = failedCompulsoryCount === 0 && percentage >= 33;
        const result = isPass ? 'PASS' : 'FAIL';

        let division = 'F';
        if (isPass) {
          if (percentage >= 60) division = 'I';
          else if (percentage >= 45) division = 'II';
          else if (percentage >= 33) division = 'III';
        }

        return {
          ...s,
          marks: updatedMarks,
          totalMarks,
          percentage,
          division,
          result,
        };
      })
    );
    setIsDirty(true);
  };

  // Keyboard navigation down the column on Enter or ArrowDown
  const handleKeyDownEntry = (
    e: React.KeyboardEvent<HTMLInputElement>,
    currentRoll: string,
    field: string
  ) => {
    if (e.key === 'Enter' || e.key === 'ArrowDown') {
      e.preventDefault();
      const currentIdx = filteredScores.findIndex((st) => st.rollNo === currentRoll);
      if (currentIdx !== -1 && currentIdx < filteredScores.length - 1) {
        const nextRoll = filteredScores[currentIdx + 1].rollNo;
        const nextInput = document.querySelector<HTMLInputElement>(
          `input[data-roll="${nextRoll}"][data-field="${field}"]`
        );
        if (nextInput) {
          nextInput.focus();
          nextInput.select();
        }
      }
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      const currentIdx = filteredScores.findIndex((st) => st.rollNo === currentRoll);
      if (currentIdx > 0) {
        const prevRoll = filteredScores[currentIdx - 1].rollNo;
        const prevInput = document.querySelector<HTMLInputElement>(
          `input[data-roll="${prevRoll}"][data-field="${field}"]`
        );
        if (prevInput) {
          prevInput.focus();
          prevInput.select();
        }
      }
    }
  };

  // Toggle student absent status (sets score to 0 and records ABSENT in remarks)
  const handleToggleAbsent = (rollNo: string, field: string) => {
    const targetStudent = scores.find((s) => s.rollNo === rollNo);
    const isCurrentlyAbsent = targetStudent?.remarks === 'ABSENT';
    
    if (isCurrentlyAbsent) {
      setScores((prev) =>
        prev.map((s) => (s.rollNo === rollNo ? { ...s, remarks: '' } : s))
      );
    } else {
      handleMarkChange(rollNo, field, '0');
      setScores((prev) =>
        prev.map((s) => (s.rollNo === rollNo ? { ...s, remarks: 'ABSENT' } : s))
      );
    }
    setIsDirty(true);
  };

  // Update teacher remarks / remedial notes for a student
  const handleRemarkChange = (rollNo: string, remark: string) => {
    setScores((prev) =>
      prev.map((s) => (s.rollNo === rollNo ? { ...s, remarks: remark } : s))
    );
    setIsDirty(true);
  };

  // Save changes to backend
  const handleSaveMarks = async () => {
    if (!currentExam) return;

    // Validation Guard: Block save if any score exceeds max marks
    const errorCount = Object.keys(validationErrors).length;
    if (errorCount > 0) {
      toast({
        title: tr("Validation Error"),
        description: `Cannot save marksheet: ${errorCount} student score(s) exceed the maximum allowed marks (${isSingleSubject ? currentExam.totalMaxMarks : currentExam.maxMarksPerSubject}). Please fix highlighted cells.`,
        variant: 'destructive',
      });
      return;
    }

    try {
      setSaving(true);
      const res = await axios.put(`${API_BASE}/api/exam-results/${currentExam.examId}`, {
        studentScores: scores,
        version: currentExam.__v,
      });

      if (res.data.success) {
        setCurrentExam(res.data.data);
        setScores(res.data.data.studentScores);
        setIsDirty(false);
        setValidationErrors({});
        toast({
          title: tr("Marksheet Saved Successfully"),
          description: `All marks, totals, percentages, and summaries recalculated for ${currentExam.examName}.`,
        });
      }
    } catch (err: any) {
      console.error('Failed to save marksheet:', err);
      toast({
        title: tr("Save Failed"),
        description: err.response?.data?.errors?.join('; ') || err.response?.data?.message || err.message,
        variant: 'destructive',
      });
    } finally {
      setSaving(false);
    }
  };

  // Keyboard shortcut Ctrl+S / Cmd+S for instant saving
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        if (isDirty && !saving) {
          handleSaveMarks();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isDirty, saving, currentExam, scores, validationErrors]);

  // Create new assessment (Dual-mode: Single-Subject Class Test vs Term Exam)
  const handleCreateExam = async () => {
    if (!newExamName.trim()) {
      toast({ title: tr("Validation error"), description: tr("Assessment name is required"), variant: 'destructive' });
      return;
    }

    const isSingle = createScope === 'single_subject';
    const effectiveTotalMax = isSingle ? Number(newMaxMarks) : Number(newTotalMaxMarks);
    const selectedClassDoc = availableClasses.find((c) => c.classId === selectedClassId);
    if (!selectedClassDoc) {
      toast({ title: tr("Select a class"), description: tr("Choose one of your classes before creating an assessment."), variant: 'destructive' });
      return;
    }
    const targetClassId = selectedClassDoc.classId;
    const targetClassName = selectedClassDoc.className;
    const targetSection = selectedClassDoc.section || '';

    try {
      setLoading(true);
      const res = await axios.post(`${API_BASE}/api/exam-results`, {
        examName: newExamName.trim(),
        schoolId: selectedClassDoc.schoolId,
        classId: targetClassId,
        className: targetClassName,
        section: targetSection,
        academicYear: newAcademicYear,
        examType: isSingle ? 'class_test' : newExamType,
        subjectScope: isSingle ? 'single_subject' : 'all_subjects',
        singleSubjectKey: isSingle ? newSingleSubjectKey : '',
        month: newExamMonth,
        maxMarksPerSubject: Number(newMaxMarks),
        totalMaxMarks: effectiveTotalMax,
      });

      if (res.data.success) {
        toast({
          title: isSingle ? 'Class Test Created!' : 'New Term Marksheet Created!',
          description: `${newExamName} initialized for Class ${targetClassName}-${targetSection} ready for marks entry.`,
        });
        setCreateModalOpen(false);
        await fetchExams(targetClassId);
        setActiveExamId(res.data.data.examId);
      }
    } catch (err: any) {
      console.error('Error creating assessment:', err);
      toast({
        title: tr("Failed to create assessment"),
        description: err.response?.data?.errors?.join('; ') || err.response?.data?.message || err.message,
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  // Add Student Row
  const handleAddStudent = async () => {
    if (!newRollNo.trim() || !newStudentName.trim()) {
      toast({ title: tr("Validation error"), description: tr("Roll No and Student Name are required"), variant: 'destructive' });
      return;
    }

    if (!currentExam) return;

    try {
      const res = await axios.post(`${API_BASE}/api/exam-results/${currentExam.examId}/students`, {
        rollNo: newRollNo.trim(),
        studentName: newStudentName.trim(),
        stream: newStream,
        vocationalTrade: newTrade,
      });

      if (res.data.success) {
        setCurrentExam(res.data.data);
        setScores(res.data.data.studentScores);
        setAddStudentModalOpen(false);
        setNewRollNo('');
        setNewStudentName('');
        toast({
          title: tr("Student Added"),
          description: `${newStudentName} added to marksheet.`,
        });
      }
    } catch (err: any) {
      toast({
        title: tr("Failed to add student"),
        description: err.response?.data?.errors?.join('; ') || err.response?.data?.message || err.message,
        variant: 'destructive',
      });
    }
  };

  // Remove Student Row
  const handleRemoveStudent = async (rollNo: string, studentName: string) => {
    if (!currentExam) return;
    if (!window.confirm(`Are you sure you want to remove ${studentName} (Roll: ${rollNo}) from this exam marksheet?`)) {
      return;
    }

    try {
      const res = await axios.delete(
        `${API_BASE}/api/exam-results/${currentExam.examId}/students/${rollNo}`
      );
      if (res.data.success) {
        setCurrentExam(res.data.data);
        setScores(res.data.data.studentScores);
        toast({
          title: tr("Student Removed"),
          description: `${studentName} removed from marksheet.`,
        });
      }
    } catch (err: any) {
      toast({
        title: tr("Delete Failed"),
        description: err.response?.data?.errors?.join('; ') || err.response?.data?.message || err.message,
        variant: 'destructive',
      });
    }
  };

  // Download Excel
  const handleExportExcel = async () => {
    if (!currentExam) return;
    try {
      const { data, headers } = await axios.get(
        `${API_BASE}/api/exam-results/${encodeURIComponent(currentExam.examId)}/export-excel`,
        { responseType: 'blob' }
      );
      const link = document.createElement('a');
      link.href = URL.createObjectURL(data);
      link.download = /filename="([^"]+)"/.exec(headers['content-disposition'] || '')?.[1] || `${currentExam.examId}.xlsx`;
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 1000);
    } catch {
      toast({ title: tr("Could not download the marksheet"), variant: 'destructive' });
    }
  };

  // Filtered exams for the switcher hub
  const filteredExams = useMemo(() => {
    if (assessmentFilter === 'all') return exams;
    if (assessmentFilter === 'class_test') {
      return exams.filter(
        (e) =>
          e.examType === 'class_test' ||
          e.subjectScope === 'single_subject' ||
          (e.subjects && e.subjects.length === 1)
      );
    }
    return exams.filter(
      (e) =>
        e.examType !== 'class_test' &&
        e.subjectScope !== 'single_subject' &&
        (!e.subjects || e.subjects.length > 1)
    );
  }, [exams, assessmentFilter]);

  // Filtered student scores
  const filteredScores = useMemo(() => {
    return scores.filter((st) => {
      const matchesSearch =
        st.studentName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        st.rollNo.includes(searchTerm);

      const matchesStream =
        !isSeniorSecondary || streamFilter === 'all'
          ? true
          : streamFilter === 'Maths'
          ? st.stream === 'Maths'
          : st.stream === 'Biology';

      const matchesResult =
        resultFilter === 'all'
          ? true
          : resultFilter === 'pass'
          ? st.result === 'PASS'
          : st.result === 'FAIL';

      return matchesSearch && matchesStream && matchesResult;
    });
  }, [scores, searchTerm, streamFilter, resultFilter]);

  // Live Stats
  const liveStats = useMemo(() => {
    const total = scores.length;
    const passed = scores.filter((s) => s.result === 'PASS').length;
    const failed = total - passed;
    const passRate = total > 0 ? Math.round((passed / total) * 100) : 0;
    const div1 = scores.filter((s) => s.division === 'I').length;
    const div2 = scores.filter((s) => s.division === 'II').length;
    const div3 = scores.filter((s) => s.division === 'III').length;

    const totalScoresSum = scores.reduce((sum, s) => sum + (s.totalMarks || 0), 0);
    const avgScore = total > 0 ? Math.round((totalScoresSum / total) * 10) / 10 : 0;
    const highestScore = scores.reduce((max, s) => Math.max(max, s.totalMarks || 0), 0);

    return { total, passed, failed, passRate, div1, div2, div3, avgScore, highestScore };
  }, [scores]);

  return (
    <div className="glass-page-bg flex flex-col min-h-screen">
      <Header />

      <main className="flex-1 w-full edu-container py-6 md:py-8">
        {/* Navigation & Header */}
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4 mb-6">
          <div className="flex items-start gap-3 min-w-0">
            <Button
              variant="outline"
              size="icon"
              onClick={() => navigate('/teacher')}
              className="h-10 w-10 shrink-0 rounded-xl border-slate-300 dark:border-slate-800"
            >
              <ArrowLeft className="h-5 w-5" />
            </Button>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 dark:text-slate-100">
                  {tr("Marksheet & Assessment Manager")}</h1>
                <Badge className="bg-emerald-600 hover:bg-emerald-700 text-white font-medium whitespace-nowrap">
                  {tr("Direct Entry Mode")}</Badge>
              </div>
              <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
                {selectedClassDoc ? `${tr('Class')} ${selectedClassDoc.className}${selectedClassDoc.section ? `-${selectedClassDoc.section}` : ''}` : ''}{currentExam?.academicYear ? ` • ${tr('Academic Year')} ${currentExam.academicYear}` : ''} {tr(" • Store & evaluate marks directly with live validation")}</p>
            </div>
          </div>

          {/* Top Level Quick Actions & Class Switcher */}
          <div className="flex items-center flex-wrap gap-2.5 xl:justify-end">
            {/* Multi-Class Switcher */}
            <div className="flex items-center gap-2 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-800 px-3 py-1.5 rounded-xl shadow-xs max-w-full min-w-0">
              <School className="h-4 w-4 text-blue-600 dark:text-blue-400 shrink-0" />
              <div className="flex flex-col min-w-0">
                <span className="text-[9px] font-bold uppercase tracking-wider text-slate-400">{tr("Class Cohort")}</span>
                <select
                  value={selectedClassId}
                  onChange={(e) => {
                    const newClassId = e.target.value;
                    setSelectedClassId(newClassId);
                    setSearchParams({ classId: newClassId });
                  }}
                  className="bg-transparent text-xs sm:text-sm font-bold text-slate-900 dark:text-slate-100 outline-none cursor-pointer pr-1 max-w-full truncate"
                >
                  {availableClasses.map((c) => (
                    <option key={c.classId} value={c.classId} className="dark:bg-slate-900 text-slate-900 dark:text-slate-100">
                      {tr("Class ")}{c.className}{c.section ? `-${c.section}` : ''} {c.subject ? `· ${c.subject}` : ''} • {c.students?.length || 0} {tr(" St.")}</option>
                  ))}
                </select>
              </div>
            </div>

            <Button
              variant="outline"
              onClick={() => navigate(`/teacher/class-analytics?classId=${selectedClassId}`)}
              className="gap-2 border-blue-600 text-blue-700 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/50 rounded-xl"
            >
              <Compass className="h-4 w-4" />
              {tr("Spider Radar & Analytics")}</Button>

            <Button
              variant="outline"
              onClick={handleExportExcel}
              className="gap-2 border-emerald-600 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/50 rounded-xl"
            >
              <Download className="h-4 w-4" />
              {tr("Export Excel (.xlsx)")}</Button>

            <Button
              onClick={handleSaveMarks}
              disabled={saving || !isDirty}
              className={`gap-2 rounded-xl transition-all ${
                isDirty
                  ? 'bg-amber-600 hover:bg-amber-700 text-white shadow-md'
                  : 'bg-emerald-600 hover:bg-emerald-700 text-white'
              }`}
            >
              {saving ? (
                <RefreshCw className="h-4 w-4 animate-spin" />
              ) : (
                <Save className="h-4 w-4" />
              )}
              {isDirty ? tr("Save Unsaved Changes") : tr("Marksheet Saved")}
            </Button>
          </div>
        </div>

        {/* SECTION 1: ASSESSMENT HUB & SWITCHER (CLEAN RESPONSIVE CARDS, ZERO SCROLLBAR, ZERO CLAUSTROPHOBIA) */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm p-5 mb-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4 border-b border-slate-100 dark:border-slate-800 pb-3">
            <div>
              <div className="flex items-center gap-2">
                <Calendar className="h-4 w-4 text-blue-600" />
                <h3 className="text-sm font-bold uppercase tracking-wider text-slate-800 dark:text-slate-200">
                  {tr("Select Assessment or Create New Test")}</h3>
                <Badge variant="outline" className="text-xs font-mono ml-1">
                  {exams.length} {tr(" Total")}</Badge>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                {tr("Switch between School Term Exams (all 5 board subjects) and Subject Class Tests (single subject evaluation)")}</p>
            </div>

            <div className="flex items-center gap-2">
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  setCreateScope('single_subject');
                  setNewSingleSubjectKey('physics');
                  setNewMaxMarks(25);
                  setNewTotalMaxMarks(25);
                  setNewExamName('Physics Class Test 1 (Oct-26)');
                  setCreateModalOpen(true);
                }}
                className="text-blue-600 border-blue-300 hover:bg-blue-50 dark:border-blue-800 dark:hover:bg-blue-950/40 text-xs font-semibold rounded-xl gap-1.5 h-9 px-3"
              >
                <Plus className="h-4 w-4" />
                {tr("Create Class Test")}</Button>
              <Button
                size="sm"
                onClick={() => {
                  setCreateScope('all_subjects');
                  setNewExamType('unit_test_3');
                  setNewMaxMarks(20);
                  setNewTotalMaxMarks(100);
                  setNewExamName(`Class ${selectedClassDoc?.className || ''} – Unit Test`);
                  setCreateModalOpen(true);
                }}
                className="bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-xl gap-1.5 h-9 px-3 shadow-xs"
              >
                <Plus className="h-4 w-4" />
                {tr("Create Term Exam")}</Button>
            </div>
          </div>

          {/* Filter View Selector */}
          <div className="flex items-center gap-2 mb-3 flex-wrap">
            <span className="text-xs font-medium text-slate-500">{tr("Filter View:")}</span>
            {[
              { id: 'all', label: `${tr('All Assessments (')}${exams.length})` },
              { id: 'term', label: `${tr('🏫 Term Exams (')}${exams.filter(e => e.examType !== 'class_test' && e.subjectScope !== 'single_subject' && (!e.subjects || e.subjects.length > 1)).length})` },
              { id: 'class_test', label: `${tr('📝 Subject Class Tests (')}${exams.filter(e => e.examType === 'class_test' || e.subjectScope === 'single_subject' || e.subjects?.length === 1).length})` },
            ].map((f) => (
              <button
                key={f.id}
                onClick={() => setAssessmentFilter(f.id as any)}
                className={`text-xs px-3 py-1.5 rounded-lg font-medium transition-colors ${
                  assessmentFilter === f.id
                    ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900 font-semibold shadow-xs'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-400'
                }`}
              >
                {tr(f.label)}
              </button>
            ))}
          </div>

          {/* Assessment Cards Grid - ZERO HORIZONTAL SCROLLBAR, ZERO CLIPPING */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
            {filteredExams.map((ex) => {
              const isActive = ex.examId === activeExamId;
              const isClassTest = ex.examType === 'class_test' || ex.subjectScope === 'single_subject' || ex.subjects?.length === 1;
              const cleanTitle = ex.examName
                .replace(/Class XII\s*[–-]\s*/i, '')
                .replace(/Result Sheet/i, '')
                .replace(/\(2026-27\)/i, '')
                .trim();

              return (
                <button
                  key={ex.examId}
                  onClick={() => {
                    setActiveExamId(ex.examId);
                    setSearchParams({ examId: ex.examId });
                    setSubjectFocus('all');
                  }}
                  className={`p-3.5 rounded-xl text-left border transition-all flex flex-col justify-between ${
                    isActive
                      ? 'bg-blue-50/80 border-blue-600 dark:bg-blue-950/40 dark:border-blue-500 shadow-md ring-2 ring-blue-500/20'
                      : 'bg-white hover:bg-slate-50 dark:bg-slate-900 dark:hover:bg-slate-800/80 border-slate-200 dark:border-slate-800'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <div className="flex items-center gap-2">
                      <div className={`p-1.5 rounded-lg ${isActive ? 'bg-blue-600 text-white' : isClassTest ? 'bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300' : 'bg-slate-100 text-blue-600 dark:bg-slate-800 dark:text-blue-400'}`}>
                        {isClassTest ? <BookOpen className="h-4 w-4" /> : <FileSpreadsheet className="h-4 w-4" />}
                      </div>
                      <span className={`text-[11px] font-bold uppercase tracking-wider ${isClassTest ? 'text-amber-700 dark:text-amber-300' : 'text-blue-700 dark:text-blue-400'}`}>
                        {isClassTest ? tr("Class Test") : tr("Term Exam")}
                      </span>
                    </div>
                    {isActive && (
                      <span className="flex items-center gap-1 text-[11px] font-bold text-blue-600 dark:text-blue-400">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        {tr("Active")}</span>
                    )}
                  </div>

                  <h4 className="text-sm font-bold text-slate-900 dark:text-slate-100 line-clamp-1 mb-1">
                    {cleanTitle}
                  </h4>

                  <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 mt-2 pt-2 border-t border-slate-100 dark:border-slate-800/60">
                    <span>{isClassTest ? (ex.subjects?.[0]?.name || tr("Single Subject")) : tr("5 Board Subjects")}</span>
                    <span className="font-mono font-semibold text-slate-700 dark:text-slate-300">{tr("Max: ")}{ex.totalMaxMarks}</span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* ACTIVE ASSESSMENT CONTEXT RIBBON */}
        <div className="bg-gradient-to-r from-blue-50/90 via-white to-emerald-50/60 dark:from-blue-950/25 dark:via-slate-900 dark:to-emerald-950/15 rounded-2xl border border-blue-100 dark:border-blue-950/80 p-4 mb-6 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-xs">
          <div>
            <div className="flex items-center flex-wrap gap-2">
              <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                {currentExam?.examName || tr("Assessment Marksheet")}
              </h2>
              {currentExam?.status === 'draft' && <Badge variant="outline">{tr("Draft")}</Badge>}
              <Badge className={isSingleSubject ? 'bg-amber-600 text-white' : 'bg-blue-600 text-white'}>
                {isSingleSubject ? `Class Test: ${singleSubjectName}` : tr("Consolidated Term Exam")}
              </Badge>
              {isSingleSubject && (
                <Badge variant="outline" className="text-amber-700 border-amber-300 dark:text-amber-300">
                  {tr("Teacher: ")}{currentExam?.subjects?.[0]?.teacher || tr("Subject Teacher")}
                </Badge>
              )}
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5 flex items-center flex-wrap gap-3">
              <span><strong>{tr("Cohort:")}</strong> {tr(" Class ")}{selectedClassDoc ? `${selectedClassDoc.className}${selectedClassDoc.section ? `-${selectedClassDoc.section}` : ''}` : ''} ({scores.length} {tr(" Students)")}</span>
              <span>•</span>
              <span><strong>{tr("Scope:")}</strong> {isSingleSubject ? `1 Subject (${singleSubjectName})` : tr("5 Board Compulsory Subjects")}</span>
              <span>•</span>
              {currentExam && <span><strong>{tr("Max Marks:")}</strong> {currentExam.totalMaxMarks} ({isSingleSubject ? `${currentExam.totalMaxMarks} ${tr('Total')}` : `${currentExam.maxMarksPerSubject} ${tr('per subject')}`})</span>}
              <span>•</span>
              <span><strong>{tr("Passing Cutoff:")}</strong> 33% ({Math.ceil((currentExam?.maxMarksPerSubject || 20) * 0.33)} {tr(" marks)")}</span>
            </p>
          </div>

          <div className="flex items-center gap-2 self-start md:self-auto">
            {Object.keys(validationErrors).length > 0 && (
              <Badge variant="destructive" className="animate-bounce">
                ⚠️ {Object.keys(validationErrors).length} {tr(" Invalid Marks")}</Badge>
            )}
            {isDirty && (
              <Badge className="bg-amber-500 hover:bg-amber-600 text-white animate-pulse">
                {tr("● Unsaved Changes (Ctrl+S)")}</Badge>
            )}
          </div>
        </div>

        {/* SECTION 2: LIVE OVERVIEW STATS CARDS */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 mb-6">
          <Card className="bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 shadow-sm rounded-xl hover:shadow-md transition-all">
            <CardContent className="p-4 flex items-center justify-between">
              <div>
                <p className="text-xs font-medium text-slate-500">{tr("Total Enrolled")}</p>
                <p className="text-2xl font-bold font-mono text-slate-900 dark:text-slate-100 mt-1">
                  {liveStats.total}
                </p>
                <span className="text-[10px] text-slate-400">{tr("Class ")}{selectedClassDoc?.className || ''} {tr(" cohort")}</span>
              </div>
              <div className="p-2.5 rounded-xl bg-blue-50 dark:bg-blue-950/50 text-blue-600">
                <Users className="h-5 w-5" />
              </div>
            </CardContent>
          </Card>

          <Card className="bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 shadow-sm rounded-xl hover:shadow-md transition-all">
            <CardContent className="p-4 flex items-center justify-between">
              <div>
                <p className="text-xs font-medium text-slate-500">{tr("Proficient / Passed")}</p>
                <p className="text-2xl font-bold font-mono text-emerald-600 mt-1">{liveStats.passed}</p>
                <span className="text-[10px] text-emerald-600/80 font-medium">{tr("Benchmark cleared")}</span>
              </div>
              <div className="p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600">
                <CheckCircle2 className="h-5 w-5" />
              </div>
            </CardContent>
          </Card>

          <Card className="bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 shadow-sm rounded-xl hover:shadow-md transition-all">
            <CardContent className="p-4 flex items-center justify-between">
              <div>
                <p className="text-xs font-medium text-slate-500">{tr("Action Needed")}</p>
                <p className="text-2xl font-bold font-mono text-amber-600 mt-1">{liveStats.failed}</p>
                <span className="text-[10px] text-amber-600/90 font-medium">{tr("Support required")}</span>
              </div>
              <div className="p-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/50 text-amber-600">
                <AlertTriangle className="h-5 w-5" />
              </div>
            </CardContent>
          </Card>

          <Card className="bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 shadow-sm rounded-xl hover:shadow-md transition-all">
            <CardContent className="p-4 flex items-center justify-between">
              <div>
                <p className="text-xs font-medium text-slate-500">{tr("Pass Rate (%)")}</p>
                <p className="text-2xl font-bold font-mono text-blue-600 mt-1">{liveStats.passRate}%</p>
                <span className="text-[10px] text-slate-400">{tr("Class threshold")}</span>
              </div>
              <div className="p-2.5 rounded-xl bg-blue-50 dark:bg-blue-950/50 text-blue-600">
                <TrendingUp className="h-5 w-5" />
              </div>
            </CardContent>
          </Card>

          <Card className="bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 shadow-sm rounded-xl hover:shadow-md transition-all">
            <CardContent className="p-4 flex items-center justify-between">
              <div>
                <p className="text-xs font-medium text-slate-500">{tr("Class Average")}</p>
                <p className="text-2xl font-bold font-mono text-purple-600 mt-1">
                  {liveStats.avgScore}
                </p>
                <span className="text-[10px] text-slate-400">{tr("Out of ")}{currentExam?.totalMaxMarks || 100}</span>
              </div>
              <div className="p-2.5 rounded-xl bg-purple-50 dark:bg-purple-950/50 text-purple-600">
                <BarChart3 className="h-5 w-5" />
              </div>
            </CardContent>
          </Card>

          <Card className="bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 shadow-sm rounded-xl hover:shadow-md transition-all">
            <CardContent className="p-4 flex items-center justify-between">
              <div>
                <p className="text-xs font-medium text-slate-500">{tr("Top Benchmark")}</p>
                <p className="text-2xl font-bold font-mono text-amber-600 mt-1">
                  {liveStats.highestScore}
                </p>
                <span className="text-[10px] text-slate-400">{tr("Highest score")}</span>
              </div>
              <div className="p-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/50 text-amber-600">
                <Award className="h-5 w-5" />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* TEACHER QUICK GUIDE (COLLAPSIBLE / INTUITIVE) */}
        <div className="bg-gradient-to-r from-blue-50/90 to-blue-50/90 dark:from-slate-800/90 dark:to-blue-950/50 border border-blue-200/80 dark:border-blue-800/60 rounded-2xl p-4 shadow-xs">
          <div
            className="flex items-center justify-between cursor-pointer select-none"
            onClick={() => setShowQuickGuide(!showQuickGuide)}
          >
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-xl bg-blue-600 text-white shadow-xs">
                <Lightbulb className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                  {tr("Teacher Guide: How to Enter Marks & Manage Students")}<Badge variant="outline" className="text-[10px] bg-white dark:bg-slate-800 border-blue-300 text-blue-700 dark:text-blue-300 font-semibold">
                    {tr("Easy 4-Step Flow")}</Badge>
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-400">
                  {showQuickGuide ? tr("Click to minimize guide") : tr("Click to view simple 4-step grading & student management instructions")}
                </p>
              </div>
            </div>
            <Button variant="ghost" size="sm" className="h-8 text-xs text-blue-700 dark:text-blue-300 gap-1 font-semibold hover:bg-blue-100/50 dark:hover:bg-slate-700/50">
              {showQuickGuide ? tr("Hide Guide") : tr("Show Instructions")}
              {showQuickGuide ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
            </Button>
          </div>

          {showQuickGuide && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 mt-3.5 pt-3.5 border-t border-blue-200/60 dark:border-blue-800/40 text-xs animate-in fade-in duration-200">
              <div className="bg-white/90 dark:bg-slate-900/80 p-3 rounded-xl border border-blue-100 dark:border-slate-800 shadow-xs flex flex-col justify-between">
                <div>
                  <span className="font-bold text-blue-700 dark:text-blue-400 text-xs flex items-center gap-1.5 mb-1.5">
                    <span className="h-5 w-5 rounded-full bg-blue-100 dark:bg-blue-900/50 text-blue-700 dark:text-blue-300 flex items-center justify-center text-[11px] font-bold">1</span>
                    {tr("Choose Assessment")}</span>
                  <p className="text-slate-600 dark:text-slate-400 text-[11px] leading-relaxed">
                    {tr("Select a Term Exam from cards above (e.g. Sept Quarterly), or click ")}<strong>{tr("+ Create Class Test")}</strong> {tr(" for a quick single-subject test.")}</p>
                </div>
              </div>

              <div className="bg-white/90 dark:bg-slate-900/80 p-3 rounded-xl border border-blue-100 dark:border-slate-800 shadow-xs flex flex-col justify-between">
                <div>
                  <span className="font-bold text-blue-700 dark:text-blue-400 text-xs flex items-center gap-1.5 mb-1.5">
                    <span className="h-5 w-5 rounded-full bg-blue-100 dark:bg-blue-900/50 text-blue-700 dark:text-blue-300 flex items-center justify-center text-[11px] font-bold">2</span>
                    {tr("Select Your Subject")}</span>
                  <p className="text-slate-600 dark:text-slate-400 text-[11px] leading-relaxed">
                    {tr("Under ")}<strong>{tr("Fast Marks Entry")}</strong>{tr(", click your subject (e.g. ")}<em>{tr("Physics")}</em>{tr(") to isolate just your column for rapid, distraction-free entry.")}</p>
                </div>
              </div>

              <div className="bg-white/90 dark:bg-slate-900/80 p-3 rounded-xl border border-blue-100 dark:border-slate-800 shadow-xs flex flex-col justify-between">
                <div>
                  <span className="font-bold text-emerald-700 dark:text-emerald-400 text-xs flex items-center gap-1.5 mb-1.5">
                    <span className="h-5 w-5 rounded-full bg-emerald-100 dark:bg-emerald-900/50 text-emerald-700 dark:text-emerald-300 flex items-center justify-center text-[11px] font-bold">3</span>
                    {tr("Type & Jump Row")}</span>
                  <p className="text-slate-600 dark:text-slate-400 text-[11px] leading-relaxed">
                    {tr("Click any score box and type. Press ")}<kbd className="bg-slate-100 dark:bg-slate-800 px-1 py-0.5 rounded border border-slate-300 dark:border-slate-700 text-[10px] font-mono font-bold">{tr("Enter")}</kbd> {tr(" or ")}<kbd className="bg-slate-100 dark:bg-slate-800 px-1 py-0.5 rounded border border-slate-300 dark:border-slate-700 text-[10px] font-mono font-bold">↓</kbd> {tr(" to jump straight down to the next student.")}</p>
                </div>
              </div>

              <div className="bg-white/90 dark:bg-slate-900/80 p-3 rounded-xl border border-blue-100 dark:border-slate-800 shadow-xs flex flex-col justify-between">
                <div>
                  <span className="font-bold text-purple-700 dark:text-purple-400 text-xs flex items-center gap-1.5 mb-1.5">
                    <span className="h-5 w-5 rounded-full bg-purple-100 dark:bg-purple-900/50 text-purple-700 dark:text-purple-300 flex items-center justify-center text-[11px] font-bold">4</span>
                    {tr("Save & Add Students")}</span>
                  <p className="text-slate-600 dark:text-slate-400 text-[11px] leading-relaxed">
                    {tr("Press ")}<kbd className="bg-slate-100 dark:bg-slate-800 px-1 py-0.5 rounded border border-slate-300 dark:border-slate-700 text-[10px] font-mono font-bold">{tr("Ctrl+S")}</kbd> {tr(" or click ")}<strong>{tr("Save Marksheet")}</strong>{tr(". Need to add a student? Click ")}<strong>{tr("+ Add Student")}</strong> {tr(" anytime!")}</p>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* SECTION 3: MARKSHEET ENTRY WORKSPACE & SUMMARY TABS */}
        <Tabs defaultValue="marksheet" className="space-y-4">
          <div className="flex flex-col gap-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <TabsList className="bg-slate-200/70 dark:bg-slate-800 p-1 rounded-xl h-auto flex flex-wrap justify-start max-w-full">
                <TabsTrigger value="marksheet" className="rounded-lg gap-2 text-sm font-medium whitespace-normal text-left">
                  <FileSpreadsheet className="h-4 w-4" />
                  {tr("Marksheet Entry Grid (")}{scores.length} {tr(" Students)")}</TabsTrigger>
                <TabsTrigger value="summary" className="rounded-lg gap-2 text-sm font-medium whitespace-normal text-left">
                  <Award className="h-4 w-4" />
                  {tr("Subjectwise Analysis & Teachers Summary")}</TabsTrigger>
              </TabsList>
            </div>

            {/* Filter controls & Subject Focus */}
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 bg-white dark:bg-slate-900 p-3 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
              <div className="flex items-center flex-wrap gap-2">
                {/* Search */}
                <div className="relative w-56">
                  <Search className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <Input
                    placeholder={tr("Search name or roll...")}
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-9 h-9 rounded-xl text-sm"
                  />
                </div>

                {/* Stream (Only for Senior Secondary: 11th & 12th) */}
                {isSeniorSecondary && (
                  <Select value={streamFilter} onValueChange={setStreamFilter}>
                    <SelectTrigger className="w-36 h-9 rounded-xl text-xs font-medium">
                      <SelectValue placeholder={tr("Stream")} />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">{tr("All Streams")}</SelectItem>
                      <SelectItem value="Maths">{tr("PCM (Maths)")}</SelectItem>
                      <SelectItem value="Biology">{tr("PCB (Biology)")}</SelectItem>
                    </SelectContent>
                  </Select>
                )}

                {/* Result */}
                <Select value={resultFilter} onValueChange={setResultFilter}>
                  <SelectTrigger className="w-36 h-9 rounded-xl text-xs font-medium">
                    <SelectValue placeholder={tr("Status Filter")} />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">{tr("All Status")}</SelectItem>
                    <SelectItem value="pass">{tr("Proficient / Passed")}</SelectItem>
                    <SelectItem value="fail">{tr("Action Needed Only")}</SelectItem>
                  </SelectContent>
                </Select>

                <Button
                  size="sm"
                  onClick={() => setAddStudentModalOpen(true)}
                  className="bg-emerald-600 hover:bg-emerald-700 text-white gap-1.5 rounded-xl h-9 text-xs font-semibold shadow-xs"
                >
                  <UserPlus className="h-3.5 w-3.5" />
                  {tr("+ Add Student")}</Button>
              </div>

              {/* Subject Fast-Entry Selector (Only for Multi-Subject Exams) */}
              {!isSingleSubject && (
                <div className="flex items-center gap-1.5 flex-wrap bg-slate-100 dark:bg-slate-800/60 p-1.5 rounded-xl border border-slate-200 dark:border-slate-700/60">
                  <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 px-1">
                    {tr("Fast Marks Entry:")}</span>
                  {[
                    { key: 'all', label: tr("📊 All 5 Subjects") },
                    { key: 'physics', label: tr("⚛️ Physics") },
                    { key: 'chemistry', label: tr("🧪 Chemistry") },
                    { key: 'streamSubject', label: tr("📐 Maths / Bio") },
                    { key: 'hindi', label: tr("📖 Hindi") },
                    { key: 'vocational', label: tr("💼 Vocational") },
                    { key: 'english', label: tr("📝 English") },
                  ].map((sub) => (
                    <Button
                      key={sub.key}
                      size="sm"
                      variant={subjectFocus === sub.key ? 'default' : 'ghost'}
                      onClick={() => setSubjectFocus(sub.key)}
                      className={`h-7 px-2.5 text-xs rounded-lg transition-all ${
                        subjectFocus === sub.key
                          ? 'bg-blue-600 text-white font-bold shadow-xs'
                          : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                      }`}
                    >
                      {sub.label}
                    </Button>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* TAB 1: MARKSHEET GRID */}
          <TabsContent value="marksheet">
            <Card className="bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 shadow-md rounded-2xl overflow-hidden">
              <CardHeader className="p-4 pb-2 border-b border-slate-100 dark:border-slate-800/80 bg-slate-50/50 dark:bg-slate-900/50">
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="text-base font-bold flex items-center gap-2">
                      <span>{currentExam?.examName || tr("Assessment Marksheet")}</span>
                      <span className="text-xs font-normal text-slate-500">
                        {isSingleSubject
                          ? `(Single-Subject Class Test • Max: ${currentExam?.totalMaxMarks})`
                          : isFocusedSingleView
                          ? `(Focused Entry: ${activeFocusSubjectName} • Max: ${currentExam?.maxMarksPerSubject || 20})`
                          : `(${tr('Max marks per subject:')} ${currentExam?.maxMarksPerSubject || 20} • ${tr('Total:')} ${currentExam?.totalMaxMarks || 100})`}
                      </span>
                    </CardTitle>
                    <CardDescription className="text-xs text-slate-500">
                      {isSingleSubject
                        ? `Class Test mode: enter ${singleSubjectName} marks. Press Enter or Down Arrow to move to the next student.`
                        : isFocusedSingleView
                        ? `Focused entry mode: entering ${activeFocusSubjectName} only. All other subjects hidden for mistake-proof grading.`
                        : tr("Edit any score cell directly. Totals, percentages, and performance status update in real-time. (Ctrl+S to save)")}
                    </CardDescription>
                  </div>
                  {isDirty && (
                    <Badge variant="outline" className="border-amber-500 text-amber-600 bg-amber-50 dark:bg-amber-950/30 text-xs animate-bounce">
                      {tr("● Unsaved Changes")}</Badge>
                  )}
                </div>
              </CardHeader>

              <div className="overflow-x-auto max-h-[640px] relative rounded-b-2xl border-t border-slate-200 dark:border-slate-800">
                <table className="w-full text-left text-sm border-separate border-spacing-0">
                  <thead className="sticky top-0 z-20 shadow-sm">
                    {isFocusedSingleView ? (
                      /* SINGLE SUBJECT / FOCUSED FAST-ENTRY TABLE HEADERS */
                      <tr>
                        <th className="sticky top-0 z-20 bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-100 font-bold uppercase tracking-wider text-xs py-3 px-2 border-b-2 border-slate-300 dark:border-slate-700 text-center w-10">
                          #
                        </th>
                        <th className="sticky top-0 left-0 z-30 bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-100 font-bold uppercase tracking-wider text-xs py-3 px-3 border-b-2 border-r border-slate-300 dark:border-slate-700 min-w-[140px] max-w-[160px] shadow-xs">
                          {tr("Student Name")}</th>
                        <th className="sticky top-0 z-20 bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-100 font-bold uppercase tracking-wider text-xs py-3 px-2 border-b-2 border-slate-300 dark:border-slate-700 text-center w-20">
                          {tr("Roll No.")}</th>
                        <th className="sticky top-0 z-20 bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-100 font-bold uppercase tracking-wider text-xs py-3 px-2 border-b-2 border-slate-300 dark:border-slate-700 text-center w-20">
                          {tr("Stream")}</th>
                        <th className="sticky top-0 z-20 bg-blue-50 text-blue-950 dark:bg-blue-950/70 dark:text-blue-200 font-bold uppercase tracking-wider text-xs py-3 px-3 border-b-2 border-blue-300 dark:border-blue-700 text-center min-w-[130px]">
                          <div>{activeFocusSubjectName} {tr(" Score")}</div>
                          <span className="block text-[10px] font-normal text-blue-600 dark:text-blue-400 mt-0.5">
                            {tr("(Max: ")}{isSingleSubject ? currentExam?.totalMaxMarks : currentExam?.maxMarksPerSubject} {tr(" • Pass: ")}{Math.ceil((isSingleSubject ? (currentExam?.totalMaxMarks || 20) : (currentExam?.maxMarksPerSubject || 20)) * 0.33)})
                          </span>
                        </th>
                        <th className="sticky top-0 z-20 bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-100 font-bold uppercase tracking-wider text-xs py-3 px-2 border-b-2 border-slate-300 dark:border-slate-700 text-center w-16">
                          %
                        </th>
                        <th className="sticky top-0 z-20 bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-100 font-bold uppercase tracking-wider text-xs py-3 px-2 border-b-2 border-slate-300 dark:border-slate-700 text-center w-28">
                          {tr("Status")}</th>
                        <th className="sticky top-0 z-20 bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-100 font-bold uppercase tracking-wider text-xs py-3 px-2 border-b-2 border-slate-300 dark:border-slate-700 text-center w-16">
                          {tr("Absent")}</th>
                        <th className="sticky top-0 z-20 bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-100 font-bold uppercase tracking-wider text-xs py-3 px-2 border-b-2 border-slate-300 dark:border-slate-700 min-w-[120px] max-w-[140px]">
                          {tr("Remarks")}</th>
                        <th className="sticky top-0 z-20 bg-slate-100 text-slate-400 dark:bg-slate-800 dark:text-slate-400 font-bold uppercase tracking-wider text-xs py-3 px-1 border-b-2 border-slate-300 dark:border-slate-700 text-center w-10">
                          {tr("Del")}</th>
                      </tr>
                    ) : (
                      /* CONSOLIDATED 5-SUBJECT BOARD EXAM HEADERS */
                      <tr>
                        <th className="sticky top-0 z-20 bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-100 font-bold uppercase tracking-wider text-xs py-2.5 px-1 border-b-2 border-slate-300 dark:border-slate-700 text-center w-8">
                          #
                        </th>
                        <th className="sticky top-0 left-0 z-30 bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-100 font-bold uppercase tracking-wider text-xs py-2.5 px-2 border-b-2 border-r border-slate-300 dark:border-slate-700 min-w-[125px] max-w-[135px] shadow-xs">
                          {tr("Student Name")}</th>
                        <th className="sticky top-0 z-20 bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-100 font-bold uppercase tracking-wider text-xs py-2.5 px-1 border-b-2 border-slate-300 dark:border-slate-700 text-center w-14">
                          {tr("Roll")}</th>
                        <th className="sticky top-0 z-20 bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-100 font-bold uppercase tracking-wider text-xs py-2.5 px-1 border-b-2 border-slate-300 dark:border-slate-700 text-center w-16">
                          {tr("Stream")}</th>
                        {examSubjects.map((col) => {
                          const maxVal = col.maxMarks || currentExam?.maxMarksPerSubject || 20;
                          return (
                            <th
                              key={col.key}
                              className="sticky top-0 z-20 bg-slate-100 text-blue-900 dark:bg-slate-800 dark:text-blue-300 font-bold uppercase tracking-wider text-[11px] py-2 px-0.5 border-b-2 border-slate-300 dark:border-slate-700 text-center w-12"
                            >
                              <div className="truncate font-semibold leading-tight" title={col.label}>
                                {col.key === 'vocational' ? tr("Media/Hlt") : col.key === 'streamSubject' ? tr("Math/Bio") : col.key === 'socialScience' ? tr("Soc.Sci") : tr(col.label)}
                              </div>
                              <span className="block text-[9px] font-normal text-slate-500 leading-none mt-0.5">
                                ({maxVal})
                              </span>
                            </th>
                          );
                        })}
                        <th className="sticky top-0 z-20 bg-slate-200 text-slate-900 dark:bg-slate-700 dark:text-slate-100 font-bold uppercase tracking-wider text-xs py-2.5 px-1 border-b-2 border-slate-300 dark:border-slate-700 text-center w-12">
                          {tr("Total")}<span className="block text-[9px] font-normal text-slate-500 leading-none mt-0.5">
                            ({currentExam?.totalMaxMarks})
                          </span>
                        </th>
                        <th className="sticky top-0 z-20 bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-100 font-bold uppercase tracking-wider text-xs py-2.5 px-0.5 border-b-2 border-slate-300 dark:border-slate-700 text-center w-10">
                          %
                        </th>
                        <th className="sticky top-0 z-20 bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-100 font-bold uppercase tracking-wider text-xs py-2.5 px-0.5 border-b-2 border-slate-300 dark:border-slate-700 text-center w-10">
                          {tr("DIV")}</th>
                        <th className="sticky top-0 z-20 bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-100 font-bold uppercase tracking-wider text-xs py-2.5 px-1 border-b-2 border-slate-300 dark:border-slate-700 text-center w-20">
                          {tr("Result")}</th>
                        <th className="sticky top-0 z-20 bg-slate-100 text-slate-400 dark:bg-slate-800 dark:text-slate-400 font-bold uppercase tracking-wider text-xs py-2.5 px-0.5 border-b-2 border-slate-300 dark:border-slate-700 text-center w-8">
                          {tr("Del")}</th>
                      </tr>
                    )}
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800 font-medium bg-white dark:bg-slate-900">
                    {filteredScores.map((st, idx) => {
                      const maxAllowed = isSingleSubject
                        ? (currentExam?.totalMaxMarks || 20)
                        : (currentExam?.maxMarksPerSubject || 20);
                      const passThreshold = Math.ceil(maxAllowed * 0.33);
                      const isAbsent = st.remarks === 'ABSENT';

                      if (isFocusedSingleView) {
                        /* FOCUSED SINGLE SUBJECT / CLASS TEST ROW */
                        const val = st.marks[activeFocusSubjectKey] ?? 0;
                        const errorKey = `${st.rollNo}-${activeFocusSubjectKey}`;
                        const isExceeding = val > maxAllowed || Boolean(validationErrors[errorKey]);
                        const isSubFail = val < passThreshold && !isExceeding && !isAbsent;

                        return (
                          <tr
                            key={st.rollNo}
                            className={`hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors ${
                              isAbsent
                                ? 'bg-slate-100/50 dark:bg-slate-900/50'
                                : isSubFail
                                ? 'bg-amber-50/25 dark:bg-amber-950/20'
                                : idx % 2 === 0
                                ? 'bg-white dark:bg-slate-900'
                                : 'bg-slate-50/40 dark:bg-slate-900/40'
                            }`}
                          >
                            <td className="py-3 px-3 text-center text-slate-600 dark:text-slate-400 font-mono text-sm border-b border-slate-100 dark:border-slate-800">
                              {st.sNo}
                            </td>
                            <td className="sticky left-0 z-10 bg-white dark:bg-slate-900 py-3 px-4 text-slate-900 dark:text-slate-100 font-bold text-sm truncate max-w-[180px] border-b border-r border-slate-200 dark:border-slate-800 shadow-xs">
                              {st.studentName}
                            </td>
                            <td className="py-3 px-3 text-center text-slate-700 dark:text-slate-300 font-mono font-bold text-sm border-b border-slate-100 dark:border-slate-800">
                              {st.rollNo}
                            </td>
                            <td className="py-3 px-3 text-center border-b border-slate-100 dark:border-slate-800">
                              <span className={`inline-block text-xs px-2.5 py-0.5 rounded-md font-semibold ${
                                st.stream === 'Maths'
                                  ? 'bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300'
                                  : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                              }`}>
                                {st.stream}
                              </span>
                            </td>

                            {/* Focused Single Subject Input */}
                            <td className="py-2.5 px-3 text-center border-b border-slate-100 dark:border-slate-800">
                              <div className="flex items-center justify-center gap-1.5">
                                <input
                                  type="number"
                                  min="0"
                                  max={maxAllowed}
                                  data-roll={st.rollNo}
                                  data-field={activeFocusSubjectKey}
                                  value={val}
                                  onFocus={(e) => e.target.select()}
                                  onKeyDown={(e) => handleKeyDownEntry(e, st.rollNo, activeFocusSubjectKey)}
                                  onChange={(e) => handleMarkChange(st.rollNo, activeFocusSubjectKey, e.target.value)}
                                  className={`w-20 text-center py-2 px-1 rounded-xl text-base font-bold font-mono border-2 transition-all outline-none shadow-xs ${
                                    isExceeding
                                      ? 'border-rose-500 bg-rose-50 text-rose-900 ring-2 ring-rose-400'
                                      : isSubFail
                                      ? 'border-amber-300 bg-amber-50/80 text-amber-900 focus:border-amber-500 focus:bg-white'
                                      : 'border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:border-blue-600 focus:ring-2 focus:ring-blue-200'
                                  }`}
                                />
                                <span className="text-xs font-mono text-slate-400 select-none">/ {maxAllowed}</span>
                              </div>
                            </td>

                            {/* % Score */}
                            <td className="py-3 px-3 text-center font-mono font-bold text-sm text-slate-800 dark:text-slate-200 border-b border-slate-100 dark:border-slate-800">
                              {maxAllowed > 0 ? Math.round((val / maxAllowed) * 100) : 0}%
                            </td>

                            {/* Status */}
                            <td className="py-3 px-3 text-center border-b border-slate-100 dark:border-slate-800">
                              {isAbsent ? (
                                <Badge variant="outline" className="bg-slate-100 text-slate-600 border-slate-300 font-semibold text-xs">
                                  {tr("Absent (AB)")}</Badge>
                              ) : val >= passThreshold ? (
                                <Badge className="bg-emerald-600 hover:bg-emerald-600 text-white font-semibold text-xs px-2.5 py-0.5">
                                  {tr("Passed")}</Badge>
                              ) : (
                                <Badge className="bg-amber-600 hover:bg-amber-600 text-white font-semibold text-xs px-2.5 py-0.5">
                                  {tr("Action Needed")}</Badge>
                              )}
                            </td>

                            {/* Absent Toggle Button */}
                            <td className="py-3 px-2 text-center border-b border-slate-100 dark:border-slate-800">
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => handleToggleAbsent(st.rollNo, activeFocusSubjectKey)}
                                className={`h-7 px-2 text-xs font-mono font-bold rounded-lg ${
                                  isAbsent ? 'bg-rose-100 text-rose-700 hover:bg-rose-200' : 'text-slate-400 hover:bg-slate-200'
                                }`}
                                title={tr("Toggle Absent")}
                              >
                                {isAbsent ? tr("ABS") : tr("AB")}
                              </Button>
                            </td>

                            {/* Remarks */}
                            <td className="py-2 px-2 border-b border-slate-100 dark:border-slate-800">
                              <Input
                                placeholder={tr("Optional remarks")}
                                value={st.remarks || ''}
                                onChange={(e) => handleRemarkChange(st.rollNo, e.target.value)}
                                className="h-8 text-xs rounded-lg min-w-[110px] max-w-[140px]"
                              />
                            </td>

                            {/* Delete Row */}
                            <td className="py-2 px-2 text-center border-b border-slate-100 dark:border-slate-800">
                              <button
                                onClick={() => handleRemoveStudent(st.rollNo, st.studentName)}
                                title={tr("Delete student")}
                                className="text-slate-400 hover:text-rose-600 transition-colors p-1"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </td>
                          </tr>
                        );
                      }

                      /* CONSOLIDATED 5-SUBJECT ROW */
                      const isFail = st.result === 'FAIL';
                      return (
                        <tr
                          key={st.rollNo}
                          className={`hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors ${
                            isFail
                              ? 'bg-amber-50/20 dark:bg-amber-950/15'
                              : idx % 2 === 0
                              ? 'bg-white dark:bg-slate-900'
                              : 'bg-slate-50/40 dark:bg-slate-900/40'
                          }`}
                        >
                          <td className="py-2 px-1 text-center text-slate-600 dark:text-slate-400 font-mono text-xs border-b border-slate-100 dark:border-slate-800">
                            {st.sNo}
                          </td>
                          <td className="sticky left-0 z-10 bg-white dark:bg-slate-900 py-2 px-2 text-slate-900 dark:text-slate-100 font-bold text-xs truncate max-w-[135px] border-b border-r border-slate-200 dark:border-slate-800 shadow-xs">
                            {st.studentName}
                          </td>
                          <td className="py-2 px-1 text-center text-slate-700 dark:text-slate-300 font-mono font-bold text-xs border-b border-slate-100 dark:border-slate-800">
                            {st.rollNo}
                          </td>
                          <td className="py-2 px-1 text-center border-b border-slate-100 dark:border-slate-800">
                            <span
                              className={`inline-block text-[10px] px-1.5 py-0.5 rounded font-semibold whitespace-nowrap ${
                                st.stream === 'Maths'
                                  ? 'bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300'
                                  : st.stream === 'Biology'
                                  ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                                  : 'bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-300'
                              }`}
                              title={`${st.stream || tr("General")} • ${st.vocationalTrade || tr("General")}`}
                            >
                              {st.stream || tr("General")}
                            </span>
                          </td>

                          {/* Dynamic Marks Input Cells */}
                          {examSubjects.map((f) => {
                            const val = (st.marks as any)[f.key] ?? 0;
                            const errorKey = `${st.rollNo}-${f.key}`;
                            const subMax = f.maxMarks || maxAllowed;
                            const subPass = Math.ceil(subMax * 0.33);
                            const isExceeding = val > subMax || Boolean(validationErrors[errorKey]);
                            const isSubFail = val < subPass && !isExceeding;

                            return (
                              <td key={f.key} className="py-1.5 px-0.5 text-center border-b border-slate-100 dark:border-slate-800">
                                <div className="inline-block relative">
                                  <input
                                    type="number"
                                    min="0"
                                    max={subMax}
                                    data-roll={st.rollNo}
                                    data-field={f.key}
                                    value={val}
                                    onFocus={(e) => e.target.select()}
                                    onKeyDown={(e) => handleKeyDownEntry(e, st.rollNo, f.key)}
                                    onChange={(e) =>
                                      handleMarkChange(st.rollNo, f.key, e.target.value)
                                    }
                                    className={`w-11 text-center py-1 px-0.5 rounded-lg text-xs font-bold font-mono border transition-all outline-none shadow-xs ${
                                      isExceeding
                                        ? 'border-rose-500 bg-rose-50 text-rose-900 ring-2 ring-rose-400 dark:bg-rose-950/70 dark:text-rose-200'
                                        : isSubFail
                                        ? 'border-amber-300 bg-amber-50/80 text-amber-900 dark:bg-amber-950/40 dark:text-amber-200 dark:border-amber-800 focus:ring-2 focus:ring-amber-500'
                                        : 'border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 focus:ring-2 focus:ring-blue-500'
                                    }`}
                                    title={
                                      isExceeding
                                        ? `Exceeds max allowed marks (${maxAllowed})`
                                        : isSubFail
                                        ? `Below benchmark (${passThreshold} needed)`
                                        : tr("Proficient")
                                    }
                                  />
                                </div>
                              </td>
                            );
                          })}

                          {/* Calculated Total */}
                          <td className="py-2 px-1 text-center font-extrabold text-slate-900 dark:text-slate-100 bg-slate-100/60 dark:bg-slate-800/60 font-mono text-xs border-b border-slate-100 dark:border-slate-800">
                            {st.totalMarks}
                          </td>

                          {/* Calculated Percentage */}
                          <td className="py-2 px-0.5 text-center font-mono font-bold text-xs text-slate-800 dark:text-slate-200 border-b border-slate-100 dark:border-slate-800">
                            {st.percentage}%
                          </td>

                          {/* Division */}
                          <td className="py-2 px-0.5 text-center font-bold border-b border-slate-100 dark:border-slate-800">
                            <span
                              className={`inline-block px-1 py-0.5 rounded text-[10px] font-bold ${
                                st.division === 'I'
                                  ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300 border border-amber-300/50'
                                  : st.division === 'II'
                                  ? 'bg-blue-100 text-blue-800 dark:bg-blue-950/60 dark:text-blue-300'
                                  : st.division === 'III'
                                  ? 'bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                                  : 'bg-amber-100 text-amber-900 dark:bg-amber-950/60 dark:text-amber-300 border border-amber-300/50'
                              }`}
                            >
                              {st.division === 'I' ? 'I' : st.division === 'II' ? tr("II") : st.division === 'III' ? tr("III") : '—'}
                            </span>
                          </td>

                          {/* Result */}
                          <td className="py-2 px-1 text-center border-b border-slate-100 dark:border-slate-800">
                            <Badge
                              className={`text-[10px] font-bold tracking-tight px-1.5 py-0.5 rounded-md border-0 whitespace-nowrap ${
                                st.result === 'PASS'
                                  ? 'bg-emerald-600 hover:bg-emerald-600 text-white shadow-xs'
                                  : 'bg-amber-600 hover:bg-amber-600 text-white shadow-xs'
                              }`}
                            >
                              {st.result === 'PASS' ? tr("Passed") : tr("Action Needed")}
                            </Badge>
                          </td>

                          {/* Actions */}
                          <td className="py-2 px-0.5 text-center border-b border-slate-100 dark:border-slate-800">
                            <button
                              onClick={() => handleRemoveStudent(st.rollNo, st.studentName)}
                              title={tr("Delete row")}
                              className="text-slate-400 hover:text-rose-600 transition-colors p-1"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {filteredScores.length === 0 && (
                <div className="py-14 text-center text-slate-500 bg-slate-50/50 dark:bg-slate-900/50">
                  <FileSpreadsheet className="h-10 w-10 mx-auto mb-2 opacity-40 text-slate-400" />
                  <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">{tr("No students match the current filters")}</p>
                  <p className="text-xs text-slate-500 mt-0.5">{tr("Try clearing your search query or reset the filter dropdowns.")}</p>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      setSearchTerm('');
                      setStreamFilter('all');
                      setResultFilter('all');
                    }}
                    className="mt-3 text-xs rounded-xl"
                  >
                    {tr("Reset Filters")}</Button>
                </div>
              )}

              {/* Bottom Footer Action */}
              <div className="p-4 border-t border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-3 bg-slate-50/40 dark:bg-slate-900/40">
                <div className="text-xs text-slate-500">
                  {tr("Showing ")}{filteredScores.length} {tr(" of ")}{scores.length} {tr(" registered students • ")}{isSingleSubject ? `Single-Subject Assessment (${singleSubjectName})` : tr("Chhattisgarh State Board 5-Subject Standard (D+E+F+G+H)")}
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setAddStudentModalOpen(true)}
                    className="gap-1 rounded-xl text-xs"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    {tr("Add Student Row")}</Button>
                  <Button
                    size="sm"
                    onClick={handleSaveMarks}
                    disabled={saving || !isDirty}
                    className="bg-emerald-600 hover:bg-emerald-700 text-white gap-1 rounded-xl text-xs font-semibold"
                  >
                    <Save className="h-3.5 w-3.5" />
                    {tr("Save Marksheet Changes")}</Button>
                </div>
              </div>
            </Card>
          </TabsContent>

          {/* TAB 2: SUBJECTWISE SUMMARY */}
          <TabsContent value="summary">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <Card className="lg:col-span-2 bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 shadow-md rounded-2xl overflow-hidden">
                <CardHeader className="p-4 border-b border-slate-100 dark:border-slate-800">
                  <CardTitle className="text-base font-bold flex items-center gap-2">
                    <BookOpen className="h-5 w-5 text-blue-600" />
                    {tr("Subject Performance & Assigned Subject Teachers")}</CardTitle>
                  <CardDescription className="text-xs text-slate-500">
                    {tr("Calculated summary matching official school performance reporting")}</CardDescription>
                </CardHeader>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 font-semibold">
                      <tr>
                        <th className="py-2.5 px-3">{tr("Subject")}</th>
                        <th className="py-2.5 px-3 text-center">{tr("Enrolled")}</th>
                        <th className="py-2.5 px-3 text-center">{tr("Present")}</th>
                        <th className="py-2.5 px-3 text-center text-emerald-600">{tr("Passed")}</th>
                        <th className="py-2.5 px-3 text-center text-blue-600">{tr("Passed %")}</th>
                        <th className="py-2.5 px-3 text-center text-amber-600">{tr("Action Needed")}</th>
                        <th className="py-2.5 px-3">{tr("Subject Teacher")}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800 font-medium">
                      {(currentExam?.subjectwiseSummary || []).map((sw) => (
                        <tr key={tr(sw.subject)} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/50">
                          <td className="py-2.5 px-3 font-semibold text-slate-900 dark:text-slate-100">
                            {tr(sw.subject)}
                          </td>
                          <td className="py-2.5 px-3 text-center text-slate-600 dark:text-slate-400 font-mono">
                            {sw.enrolled}
                          </td>
                          <td className="py-2.5 px-3 text-center text-slate-600 dark:text-slate-400 font-mono">
                            {sw.present}
                          </td>
                          <td className="py-2.5 px-3 text-center text-emerald-600 font-bold font-mono">
                            {sw.passed}
                          </td>
                          <td className="py-2.5 px-3 text-center">
                            <span
                              className={`inline-block px-2 py-0.5 rounded-full text-[11px] font-bold ${
                                sw.passPercentage >= 90
                                  ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                                  : sw.passPercentage >= 70
                                  ? 'bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300'
                                  : 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                              }`}
                            >
                              {sw.passPercentage}%
                            </span>
                          </td>
                          <td className="py-2.5 px-3 text-center text-amber-600 font-bold font-mono">
                            {sw.failed}
                          </td>
                          <td className="py-2.5 px-3 text-slate-700 dark:text-slate-300 font-medium">
                            {sw.subjectTeacher}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </Card>

              {/* Overall Summary Card */}
              <div className="space-y-4">
                <Card className="bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 shadow-md rounded-2xl p-5">
                  <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2 mb-3">
                    <Sparkles className="h-4 w-4 text-emerald-600" />
                    {tr("Overall Class Progression")}</h3>
                  <div className="space-y-3 text-xs">
                    <div className="flex justify-between items-center py-1.5 border-b border-slate-100 dark:border-slate-800">
                      <span className="text-slate-500">{tr("Cohort Enrolled:")}</span>
                      <span className="font-mono font-bold text-slate-900 dark:text-slate-100">
                        {currentExam?.overallSummary?.enrolled || scores.length}
                      </span>
                    </div>
                    <div className="flex justify-between items-center py-1.5 border-b border-slate-100 dark:border-slate-800">
                      <span className="text-slate-500">{tr("Passed Benchmark:")}</span>
                      <span className="font-mono font-bold text-emerald-600">
                        {currentExam?.overallSummary?.passed || liveStats.passed}
                      </span>
                    </div>
                    <div className="flex justify-between items-center py-1.5 border-b border-slate-100 dark:border-slate-800">
                      <span className="text-slate-500">{tr("Overall Pass %:")}</span>
                      <span className="font-mono font-bold text-blue-600">
                        {currentExam?.overallSummary?.passPercentage || liveStats.passRate}%
                      </span>
                    </div>
                    <div className="flex justify-between items-center py-1.5 border-b border-slate-100 dark:border-slate-800">
                      <span className="text-slate-500">{tr("Action Needed (1 Sub):")}</span>
                      <span className="font-mono font-bold text-amber-600">
                        {currentExam?.overallSummary?.failedInOne || 0}
                      </span>
                    </div>
                    <div className="flex justify-between items-center py-1.5">
                      <span className="text-slate-500">{tr("Action Needed (2+ Subs):")}</span>
                      <span className="font-mono font-bold text-amber-700">
                        {currentExam?.overallSummary?.failedInTwo || 0}
                      </span>
                    </div>
                  </div>
                </Card>
              </div>
            </div>
          </TabsContent>
        </Tabs>

        {/* MODAL 1: CREATE NEW ASSESSMENT (DUAL MODE: SINGLE SUBJECT CLASS TEST VS ALL SUBJECTS TERM EXAM) */}
        <Dialog open={createModalOpen} onOpenChange={setCreateModalOpen}>
          <DialogContent className="max-w-lg rounded-2xl">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2 text-lg">
                <Plus className="h-5 w-5 text-blue-600" />
                {tr("Create New Assessment / Marksheet")}</DialogTitle>
            </DialogHeader>

            {/* Scope Switcher: Single Subject Class Test vs All Subjects Board Exam */}
            <div className="grid grid-cols-2 gap-2 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl my-1">
              <button
                type="button"
                onClick={() => {
                  setCreateScope('single_subject');
                  setNewExamName('Physics Class Test 1 (Oct-26)');
                  setNewMaxMarks(25);
                  setNewTotalMaxMarks(25);
                }}
                className={`py-2 px-3 text-xs font-bold rounded-lg transition-all flex items-center justify-center gap-2 ${
                  createScope === 'single_subject'
                    ? 'bg-white dark:bg-slate-900 text-blue-700 dark:text-blue-300 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
                }`}
              >
                <BookOpen className="h-4 w-4" />
                {tr("Single-Subject Class Test")}</button>
              <button
                type="button"
                onClick={() => {
                  setCreateScope('all_subjects');
                  setNewExamName(`Class ${selectedClassDoc?.className || ''} – Unit Test`);
                  setNewMaxMarks(20);
                  setNewTotalMaxMarks(100);
                }}
                className={`py-2 px-3 text-xs font-bold rounded-lg transition-all flex items-center justify-center gap-2 ${
                  createScope === 'all_subjects'
                    ? 'bg-white dark:bg-slate-900 text-blue-700 dark:text-blue-300 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
                }`}
              >
                <FileSpreadsheet className="h-4 w-4" />
                {tr("Term Exam (All Subjects)")}</button>
            </div>

            <div className="space-y-4 py-2 text-xs">
              {/* If Single Subject: Subject Selector */}
              {createScope === 'single_subject' && (
                <div className="space-y-1.5">
                  <Label>{tr("Select Subject for Class Test")}</Label>
                  <Select
                    value={newSingleSubjectKey}
                    onValueChange={(val) => {
                      setNewSingleSubjectKey(val);
                      const map: Record<string, string> = {
                        physics: 'Physics',
                        chemistry: 'Chemistry',
                        streamSubject: 'Mathematics / Biology',
                        hindi: 'Hindi',
                        vocational: 'Vocational (Media & Healthcare)',
                        english: 'English',
                      };
                      setNewExamName(`${map[val] || val} Class Test 1 (${newExamMonth}-26)`);
                    }}
                  >
                    <SelectTrigger className="rounded-xl">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {selectedClassId.includes('09') || selectedClassId.includes('10') ? (
                        <>
                          <SelectItem value="science">{tr("🔬 Science")}</SelectItem>
                          <SelectItem value="socialScience">{tr("🌍 Social Science")}</SelectItem>
                          <SelectItem value="mathematics">{tr("📐 Mathematics")}</SelectItem>
                          <SelectItem value="hindi">{tr("📖 Hindi")}</SelectItem>
                          <SelectItem value="english">{tr("📝 English")}</SelectItem>
                        </>
                      ) : (
                        <>
                          <SelectItem value="physics">{tr("⚛️ Physics")}</SelectItem>
                          <SelectItem value="chemistry">{tr("🧪 Chemistry")}</SelectItem>
                          <SelectItem value="streamSubject">{tr("📐 Mathematics / Biology")}</SelectItem>
                          <SelectItem value="hindi">{tr("📖 Hindi")}</SelectItem>
                          <SelectItem value="vocational">{tr("💼 Vocational Trade (Media / Health)")}</SelectItem>
                          <SelectItem value="english">{tr("📝 English")}</SelectItem>
                        </>
                      )}
                    </SelectContent>
                  </Select>
                </div>
              )}

              <div className="space-y-1.5">
                <Label htmlFor="examName">
                  {createScope === 'single_subject' ? tr("Class Test Title") : tr("Exam Title")}
                </Label>
                <Input
                  id="examName"
                  placeholder={
                    createScope === 'single_subject'
                      ? tr("e.g., Physics Chapter 2 Class Test (Oct-26)")
                      : tr("e.g., Unit Test Result Sheet (Nov)")
                  }
                  value={newExamName}
                  onChange={(e) => setNewExamName(e.target.value)}
                  className="rounded-xl"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                {createScope === 'all_subjects' && (
                  <div className="space-y-1.5">
                    <Label>{tr("Exam Type")}</Label>
                    <Select value={newExamType} onValueChange={setNewExamType}>
                      <SelectTrigger className="rounded-xl">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="unit_test_1">{tr("Unit Test 1")}</SelectItem>
                        <SelectItem value="unit_test_2">{tr("Unit Test 2")}</SelectItem>
                        <SelectItem value="unit_test_3">{tr("Unit Test 3")}</SelectItem>
                        <SelectItem value="quarterly">{tr("Quarterly Exam")}</SelectItem>
                        <SelectItem value="half_yearly">{tr("Half Yearly Exam")}</SelectItem>
                        <SelectItem value="pre_board">{tr("Pre-Board Exam")}</SelectItem>
                        <SelectItem value="annual">{tr("Annual Exam")}</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                )}

                <div className={`space-y-1.5 ${createScope === 'single_subject' ? 'col-span-2' : ''}`}>
                  <Label>{tr("Month")}</Label>
                  <Select
                    value={newExamMonth}
                    onValueChange={(val) => {
                      setNewExamMonth(val);
                      if (createScope === 'single_subject') {
                        const map: Record<string, string> = {
                          physics: 'Physics',
                          chemistry: 'Chemistry',
                          streamSubject: 'Maths / Bio',
                          hindi: 'Hindi',
                          vocational: 'Vocational',
                          english: 'English',
                        };
                        setNewExamName(`${map[newSingleSubjectKey] || 'Subject'} Class Test (${val}-26)`);
                      }
                    }}
                  >
                    <SelectTrigger className="rounded-xl">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="July">{tr("July")}</SelectItem>
                      <SelectItem value="August">{tr("August")}</SelectItem>
                      <SelectItem value="September">{tr("September")}</SelectItem>
                      <SelectItem value="October">{tr("October")}</SelectItem>
                      <SelectItem value="November">{tr("November")}</SelectItem>
                      <SelectItem value="December">{tr("December")}</SelectItem>
                      <SelectItem value="January">{tr("January")}</SelectItem>
                      <SelectItem value="February">{tr("February")}</SelectItem>
                      <SelectItem value="March">{tr("March")}</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {/* Max Marks configuration */}
              {createScope === 'single_subject' ? (
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Label>{tr("Max Marks for this Test")}</Label>
                    <span className="text-slate-400 font-mono text-[11px]">{tr("Passing Cutoff: ")}{Math.ceil(newMaxMarks * 0.33)} (33%)</span>
                  </div>
                  <div className="flex items-center gap-2">
                    {[10, 20, 25, 30, 50].map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => {
                          setNewMaxMarks(preset);
                          setNewTotalMaxMarks(preset);
                        }}
                        className={`px-3 py-1.5 rounded-lg border text-xs font-mono font-bold transition-all ${
                          newMaxMarks === preset
                            ? 'bg-blue-600 text-white border-blue-600 shadow-xs'
                            : 'border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800'
                        }`}
                      >
                        {preset} M
                      </button>
                    ))}
                  </div>
                  <Input
                    type="number"
                    value={newMaxMarks}
                    onChange={(e) => {
                      const v = Number(e.target.value);
                      setNewMaxMarks(v);
                      setNewTotalMaxMarks(v);
                    }}
                    className="rounded-xl mt-1.5"
                    placeholder={tr("Custom Max Marks")}
                  />
                  <div className="p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 text-amber-950 dark:text-amber-200 text-xs border border-amber-200/80 dark:border-amber-900/60 space-y-1.5">
                    <div className="font-bold flex items-center gap-1.5 text-amber-900 dark:text-amber-100">
                      <BookOpen className="h-4 w-4 text-amber-600 shrink-0" />
                      <span>{tr("Class Test Structure & Total Marks Logic:")}</span>
                    </div>
                    <p>
                      • <strong>{tr("Why only one subject?")}</strong> {tr(" When you conduct a class test, you are testing students on your specific curriculum (e.g. Physics). Only your subject column will be generated, keeping marks entry fast and preventing accidental mistakes in other subjects.")}</p>
                    <p>
                      • <strong>{tr("Total Marks:")}</strong> {tr(" Total Marks equals your test Maximum Marks (")}<strong>{newMaxMarks} {tr(" Marks")}</strong>).
                    </p>
                    <p>
                      • <strong>{tr("Passing Cutoff:")}</strong> {tr(" 33% standard threshold (")}<strong>{Math.ceil(newMaxMarks * 0.33)} {tr(" Marks")}</strong>).
                    </p>
                  </div>
                </div>
              ) : (
                <div className="space-y-2">
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <Label>{tr("Max Marks / Subject")}</Label>
                      <Input
                        type="number"
                        value={newMaxMarks}
                        onChange={(e) => {
                          const v = Number(e.target.value);
                          setNewMaxMarks(v);
                          setNewTotalMaxMarks(v * 5);
                        }}
                        className="rounded-xl"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label>{tr("Total Max Marks (5 Subjects)")}</Label>
                      <Input
                        type="number"
                        value={newTotalMaxMarks}
                        onChange={(e) => setNewTotalMaxMarks(Number(e.target.value))}
                        className="rounded-xl font-bold"
                      />
                    </div>
                  </div>
                  <div className="p-3.5 rounded-xl bg-blue-50 dark:bg-blue-950/40 text-blue-950 dark:text-blue-200 text-xs border border-blue-200/80 dark:border-blue-900/60 space-y-1.5">
                    <div className="font-bold flex items-center gap-1.5 text-blue-900 dark:text-blue-100">
                      <FileSpreadsheet className="h-4 w-4 text-blue-600 shrink-0" />
                      <span>{tr("Consolidated Board Examination Total Marks:")}</span>
                    </div>
                    <p>
                      • <strong>{tr("Scope:")}</strong> {tr(" Evaluates all 5 compulsory board subjects (Hindi, Vocational, Physics, Chemistry, Stream Subject).")}</p>
                    <p>
                      • <strong>{tr("Total Marks:")}</strong> {tr(" 5 Subjects × ")}{newMaxMarks} {tr(" Marks = ")}<strong>{newTotalMaxMarks} {tr(" Total Marks")}</strong>.
                    </p>
                    <p>
                      • <strong>{tr("Passing Criteria:")}</strong> {tr(" 33% per subject (")}<strong>{Math.ceil(newMaxMarks * 0.33)} {tr(" Marks")}</strong>{tr(") AND 33% aggregate (")}<strong>{Math.ceil(newTotalMaxMarks * 0.33)} {tr(" Marks")}</strong>).
                    </p>
                  </div>
                </div>
              )}

              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 text-slate-600 dark:text-slate-400 text-xs">
                {tr("👥 All students enrolled in the selected class will be added automatically, ready for marks entry.")}</div>
            </div>

            <DialogFooter>
              <Button variant="outline" onClick={() => setCreateModalOpen(false)} className="rounded-xl">
                {tr("Cancel")}</Button>
              <Button onClick={handleCreateExam} className="bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-semibold">
                {tr("Create Assessment Marksheet")}</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* MODAL 2: ADD STUDENT ROW */}
        <Dialog open={addStudentModalOpen} onOpenChange={setAddStudentModalOpen}>
          <DialogContent className="max-w-md rounded-2xl">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2 text-lg">
                <UserCheck className="h-5 w-5 text-emerald-600" />
                {tr("Add Student to Marksheet")}</DialogTitle>
              <DialogDescription className="text-xs text-slate-500">
                {tr("Directly add a student to this class assessment roster. Their marks and totals will immediately be included.")}</DialogDescription>
            </DialogHeader>

            <div className="space-y-4 py-2 text-xs">
              <div className="space-y-1.5">
                <Label htmlFor="rollNo">{tr("Roll Number")}</Label>
                <Input
                  id="rollNo"
                  placeholder={tr("e.g. 12211 or 12319")}
                  value={newRollNo}
                  onChange={(e) => {
                    const r = e.target.value;
                    setNewRollNo(r);
                    if (Number(r) < 12300) {
                      setNewStream('Maths');
                      setNewTrade('Media & Entertainment');
                    } else {
                      setNewStream('Biology');
                      setNewTrade('Health Care');
                    }
                  }}
                  className="rounded-xl font-mono"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="studentName">{tr("Student Full Name")}</Label>
                <Input
                  id="studentName"
                  placeholder={tr("e.g. Rahul Sharma")}
                  value={newStudentName}
                  onChange={(e) => setNewStudentName(e.target.value)}
                  className="rounded-xl"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label>{tr("Stream")}</Label>
                  <Select value={newStream} onValueChange={setNewStream}>
                    <SelectTrigger className="rounded-xl">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Maths">{tr("PCM (Maths)")}</SelectItem>
                      <SelectItem value="Biology">{tr("PCB (Biology)")}</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <Label>{tr("Vocational Trade")}</Label>
                  <Select value={newTrade} onValueChange={setNewTrade}>
                    <SelectTrigger className="rounded-xl">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Media & Entertainment">{tr("Media & Entertainment")}</SelectItem>
                      <SelectItem value="Health Care">{tr("Health Care")}</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </div>

            <DialogFooter>
              <Button variant="outline" onClick={() => setAddStudentModalOpen(false)} className="rounded-xl">
                {tr("Cancel")}</Button>
              <Button onClick={handleAddStudent} className="bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl">
                {tr("Add to Marksheet")}</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* DOCKED BOTTOM SAVE BAR (CLEAN, WIDE, NON-BLOCKING) */}
        {isDirty && (
          <div className="sticky bottom-4 z-40 max-w-4xl mx-auto bg-slate-900/95 backdrop-blur-md text-white px-5 py-3 rounded-2xl shadow-2xl border border-slate-700/80 flex items-center justify-between gap-4 animate-in fade-in slide-in-from-bottom-3 duration-200 mt-4">
            <div className="flex items-center gap-3">
              <span className="h-2.5 w-2.5 rounded-full bg-amber-400 animate-pulse" />
              <div>
                <p className="text-xs sm:text-sm font-bold text-white">
                  {tr("Unsaved Changes in Marksheet")}</p>
                <p className="text-[11px] text-slate-400">
                  {tr("Totals & percentages recalculated live. Press ")}<kbd className="bg-slate-800 px-1.5 py-0.5 rounded text-[10px] text-slate-300 font-mono">{tr("Ctrl+S")}</kbd> {tr(" to persist.")}</p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              {Object.keys(validationErrors).length > 0 && (
                <Badge variant="destructive" className="text-xs px-2.5 py-1">
                  ⚠️ {Object.keys(validationErrors).length} {tr(" Score Errors")}</Badge>
              )}
              <Button
                size="sm"
                onClick={handleSaveMarks}
                disabled={saving}
                className="bg-emerald-600 hover:bg-emerald-700 text-white font-semibold rounded-xl gap-2 shadow-md h-9 px-4"
              >
                {saving ? <RefreshCw className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                {tr("Save Marksheet Changes")}</Button>
            </div>
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
};

export default UnitTestMarksPage;
