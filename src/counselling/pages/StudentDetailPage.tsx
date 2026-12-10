import { getActiveRole } from '@/lib/session';
import { ctFetch } from '@/counselling/lib/api';

import React, { useEffect, useState } from 'react';
import Link from '@/counselling/shims/next-link';
import { useRouter, useParams } from '@/counselling/shims/next-navigation';
import { Header } from '@/counselling/components/teacher/Header';
import { StatusBadge } from '@/counselling/components/ui/StatusBadge';
import { DeleteStudentModal } from '@/counselling/components/teacher/DeleteStudentModal';
import { StudentSummaryCard } from '@/counselling/components/teacher/StudentSummaryCard';
import {
  ArrowLeft,
  Calendar,
  GraduationCap,
  School,
  Briefcase,
  DollarSign,
  MessageSquarePlus,
  CheckCircle,
  Brain,
  Compass,
  Star,
  Target,
  ChevronDown,
  ChevronUp,
  CheckCircle2,
  XCircle,
  Award,
  Zap,
  BookOpen,
  Lightbulb,
  Trash2,
} from 'lucide-react';
import {
  formatQuestionnaireResponse,
  formatAssessmentResponse,
  getTeacherWorkingStyleLabel,
  getTeacherAreaLabels,
  FormattedQuestionnaireData,
  FormattedAssessmentData,
} from '@/counselling/lib/utils/profile-formatter';
import { teacherFeedbackQuestions } from '@/data/counselling/teacher-feedback';
import { useLanguage } from '@/counselling/lib/context/LanguageContext';

interface StudentDetail {
  id: string;
  name: string;
  dob: string;
  classGrade: string;
  school?: string | null;
  parentJob?: string | null;
  familyIncome?: string | null;
  accessCode: string;
  questionnaireStatus: string;
  assessmentStatus: string;
  feedbackStatus: string;
  questionnaireResponse?: { responses: { questionId: string; answer: unknown }[] } | null;
  assessmentResponse?: { score: number; totalQuestions: number; responses: { questionId: string; selectedAnswer: string; isCorrect: boolean }[] } | null;
  teacherFeedback?: {
    ratings: { questionId: string; rating: number | 'N/O' }[];
    strongestAreas?: string[];
    interestedAreas?: string[];
    workingStyle?: string;
    comment?: string;
  } | null;
}

export default function StudentProfilePage() {
  const { id = '' } = useParams<{ id: string }>();
  const router = useRouter();
  const { language } = useLanguage();
  const isTeacher = getActiveRole() === 'teacher';
  const counsellingHome = isTeacher ? '/teacher/counselling' : '/schooladmin/counselling';
  const [student, setStudent] = useState<StudentDetail | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [showAssessmentQuestions, setShowAssessmentQuestions] = useState(false);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const handleDeleteConfirm = async () => {
    setIsDeleting(true);
    try {
      const res = await ctFetch(`/students/${id}`, { method: 'DELETE' });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || 'Failed to delete student');
      }
      router.push('/teacher/counselling');
    } finally {
      setIsDeleting(false);
    }
  };

  useEffect(() => {
    async function fetchStudent() {
      try {
        const res = await ctFetch(`/students/${id}`);
        if (res.ok) {
          const data = await res.json();
          setStudent(data.student);
        }
      } catch {
        console.error('Error loading student profile');
      } finally {
        setIsLoading(false);
      }
    }
    fetchStudent();
  }, [id]);

  if (isLoading) {
    return (
      <div className=" font-sans">
        <Header />
        <div className="max-w-4xl mx-auto p-12 text-center text-[var(--color-text-secondary)]">
          <div className="w-6 h-6 border-2 border-[var(--color-primary)] border-t-transparent rounded-full animate-spin mx-auto mb-2" />
          <p className="text-xs font-medium">
            {language === 'hi' ? 'विद्यार्थी प्रोफ़ाइल लोड हो रहा है...' : 'Loading student profile...'}
          </p>
        </div>
      </div>
    );
  }

  if (!student) {
    return (
      <div className=" font-sans antialiased">
        <Header />
        <div className="max-w-4xl mx-auto p-12 text-center text-[var(--color-text-secondary)]">
          <p className="text-sm font-medium">
            {language === 'hi' ? 'विद्यार्थी प्रोफ़ाइल नहीं मिली।' : 'Student profile not found.'}
          </p>
          <Link href={counsellingHome} className="text-xs text-[var(--color-primary)] font-semibold hover:underline mt-2 inline-block">
            {language === 'hi' ? 'डैशबोर्ड पर लौटें' : 'Return to Dashboard'}
          </Link>
        </div>
      </div>
    );
  }

  // ShikshaSarthi students may not have a counselling profile (date of birth) yet.
  const formattedDob = student.dob ? new Date(student.dob).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  }) : '—';

  const questionnaireData: FormattedQuestionnaireData | null = student.questionnaireResponse
    ? formatQuestionnaireResponse(student.questionnaireResponse.responses, language)
    : null;

  const assessmentData: FormattedAssessmentData | null = student.assessmentResponse
    ? formatAssessmentResponse(student.assessmentResponse, language)
    : null;

  return (
    <div className=" text-[var(--color-text-primary)] font-sans antialiased pb-16">
      <Header />

      <main className="max-w-5xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
        {/* Navigation & Action Bar */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <Link
            href={counsellingHome}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--color-text-secondary)] hover:text-[var(--color-primary)] transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>{language === 'hi' ? 'डैशबोर्ड पर वापस जाएँ' : 'Back to Dashboard'}</span>
          </Link>

          <div className="flex items-center gap-2.5">
            {isTeacher && student.feedbackStatus !== 'completed' && (
              <Link
                href={`/teacher/counselling/students/${student.id}/feedback`}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 hover:from-blue-500 hover:to-violet-500 text-white font-semibold text-xs shadow-md shadow-blue-500/20 transition-all cursor-pointer"
              >
                <MessageSquarePlus className="w-4 h-4" />
                <span>{language === 'hi' ? 'शिक्षक अवलोकन प्रदान करें' : 'Provide Educator Feedback'}</span>
              </Link>
            )}

            {isTeacher && <button
              type="button"
              onClick={() => setIsDeleteOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/60 hover:bg-rose-100 dark:hover:bg-rose-900/60 transition-colors cursor-pointer"
              title={language === 'hi' ? 'विद्यार्थी हटाएं' : 'Delete Student'}
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>{language === 'hi' ? 'आकलन रीसेट करें' : 'Reset counselling'}</span>
            </button>}
          </div>
        </div>

        {/* Student Header Card */}
        <div className="bg-[var(--color-surface)] rounded-2xl p-6 sm:p-8 border border-[var(--color-border-subtle)] shadow-xs space-y-6 transition-colors">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6 border-b border-[var(--color-border-subtle)] pb-6">
            <div className="flex items-center gap-5">
              <div className="w-16 h-16 rounded-2xl bg-[var(--color-primary-soft)] text-[var(--color-primary)] flex items-center justify-center text-2xl font-bold border border-blue-200 dark:border-blue-800/40 shadow-xs shrink-0 font-[var(--font-heading)]">
                {student.name.charAt(0)}
              </div>
              <div>
                <h1 className="text-2xl font-[var(--font-heading)] text-[var(--color-text-primary)]">{student.name}</h1>
                <div className="flex flex-wrap items-center gap-2.5 text-xs text-[var(--color-text-secondary)] mt-1.5 font-medium">
                  <span className="flex items-center gap-1 text-[var(--color-primary)] font-semibold">
                    <GraduationCap className="w-3.5 h-3.5" /> {language === 'hi' ? 'कक्षा' : 'Class'} {student.classGrade}
                  </span>
                  <span className="text-[var(--color-border-subtle)]">•</span>
                  <span className="flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5" /> {language === 'hi' ? 'जन्म तिथि: ' : 'DOB: '}{formattedDob}
                  </span>
                  {student.school && (
                    <>
                      <span className="text-[var(--color-border-subtle)]">•</span>
                      <span className="flex items-center gap-1">
                        <School className="w-3.5 h-3.5" /> {student.school}
                      </span>
                    </>
                  )}
                </div>
              </div>
            </div>

            <div className="px-4 py-2.5 rounded-xl bg-[var(--color-surface-soft)] border border-[var(--color-border-subtle)] text-xs font-mono text-[var(--color-text-primary)] shrink-0 self-start sm:self-center">
              {language === 'hi' ? 'लॉगिन आईडी: ' : 'Login ID: '}<strong className="text-[var(--color-primary)] font-bold">{student.accessCode}</strong>
            </div>
          </div>

          {/* Family & Context Info */}
          {(student.parentJob || student.familyIncome) && (
            <div className="p-4 rounded-xl bg-[var(--color-surface-soft)] border border-[var(--color-border-subtle)] flex flex-wrap gap-6 text-xs">
              {student.parentJob && (
                <div className="flex items-center gap-2 text-[var(--color-text-secondary)] font-medium">
                  <Briefcase className="w-3.5 h-3.5 text-[var(--color-primary)]" />
                  <span>
                    {language === 'hi' ? 'अभिभावक का व्यवसाय: ' : 'Parent Occupation: '}
                    <strong className="text-[var(--color-text-primary)] font-semibold">{student.parentJob}</strong>
                  </span>
                </div>
              )}
              {student.familyIncome && (
                <div className="flex items-center gap-2 text-[var(--color-text-secondary)] font-medium">
                  <DollarSign className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                  <span>
                    {language === 'hi' ? 'पारिवारिक वार्षिक आय: ' : 'Family Income Range: '}
                    <strong className="text-[var(--color-text-primary)] font-semibold">{student.familyIncome}</strong>
                  </span>
                </div>
              )}
            </div>
          )}

          {/* Progress Overview Section */}
          <div>
            <h2 className="text-xs font-bold text-[var(--color-text-secondary)] uppercase tracking-wider mb-3">
              {language === 'hi' ? 'आकलन के चरण' : 'Assessment Milestones'}
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="p-4 rounded-xl bg-[var(--color-surface-soft)] border border-[var(--color-border-subtle)] flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <Compass className="w-4 h-4 text-[var(--color-primary)]" />
                  <span className="text-xs font-semibold text-[var(--color-text-primary)]">
                    {language === 'hi' ? 'विद्यार्थी खोज यात्रा' : 'Student Discovery'}
                  </span>
                </div>
                <StatusBadge status={student.questionnaireStatus} />
              </div>
              <div className="p-4 rounded-xl bg-[var(--color-surface-soft)] border border-[var(--color-border-subtle)] flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <Brain className="w-4 h-4 text-violet-600 dark:text-violet-400" />
                  <span className="text-xs font-semibold text-[var(--color-text-primary)]">
                    {language === 'hi' ? 'चिंतन चुनौती' : 'Thinking Challenge'}
                  </span>
                </div>
                <StatusBadge status={student.assessmentStatus} />
              </div>
              <div className="p-4 rounded-xl bg-[var(--color-surface-soft)] border border-[var(--color-border-subtle)] flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <MessageSquarePlus className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                  <span className="text-xs font-semibold text-[var(--color-text-primary)]">
                    {language === 'hi' ? 'शिक्षक अवलोकन' : 'Educator Feedback'}
                  </span>
                </div>
                <StatusBadge status={student.feedbackStatus} />
              </div>
            </div>
          </div>
        </div>

        {/* Executive Student Summary Section */}
        <StudentSummaryCard student={student} />

        {/* Structured Student Discovery Section */}
        <div className="bg-[var(--color-surface)] rounded-2xl p-6 sm:p-8 border border-[var(--color-border-subtle)] shadow-xs space-y-6 transition-colors">
          <div className="flex items-center justify-between border-b border-[var(--color-border-subtle)] pb-4">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-[var(--color-primary-soft)] text-[var(--color-primary)] flex items-center justify-center border border-blue-200 dark:border-blue-800/40">
                <Compass className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-lg font-[var(--font-heading)] text-[var(--color-text-primary)]">
                  {language === 'hi' ? 'विद्यार्थी खोज प्रोफ़ाइल' : 'Student Discovery Profile'}
                </h2>
                <p className="text-xs text-[var(--color-text-secondary)]">
                  {language === 'hi' ? 'स्व-घोषित रुचियां, क्षमताएं और करियर लक्ष्य' : 'Self-reported interests, strengths, and career goals'}
                </p>
              </div>
            </div>
            <StatusBadge status={student.questionnaireStatus} size="sm" />
          </div>

          {questionnaireData ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {/* Category 1: Passions & Curiosity */}
              <div className="p-5 rounded-2xl bg-[var(--color-surface-soft)] border border-[var(--color-border-subtle)] space-y-4">
                <div className="flex items-center gap-2 text-[var(--color-primary)] font-bold text-xs uppercase tracking-wider border-b border-[var(--color-border-subtle)] pb-2.5">
                  <BookOpen className="w-3.5 h-3.5" />
                  <span>{language === 'hi' ? 'जिज्ञासा एवं रुचियां' : 'Curiosity & Passions'}</span>
                </div>

                <div className="space-y-3">
                  <div>
                    <p className="text-xs font-medium text-[var(--color-text-secondary)] mb-1.5">
                      {language === 'hi' ? 'पसंदीदा विषय' : 'Favorite Subjects'}
                    </p>
                    {questionnaireData.passions.subjects.length > 0 ? (
                      <div className="flex flex-wrap gap-1.5">
                        {questionnaireData.passions.subjects.map((sub, i) => (
                          <span key={i} className="px-2.5 py-1 rounded-lg bg-[var(--color-primary-soft)] text-[var(--color-primary)] font-semibold text-xs border border-blue-200 dark:border-blue-800/40">
                            {sub}
                          </span>
                        ))}
                      </div>
                    ) : (
                      <p className="text-xs text-[var(--color-text-muted)] italic">
                        {language === 'hi' ? 'कोई निर्दिष्ट नहीं' : 'None specified'}
                      </p>
                    )}
                  </div>

                  <div>
                    <p className="text-xs font-medium text-[var(--color-text-secondary)] mb-1.5">
                      {language === 'hi' ? 'आनंददायक गतिविधियां' : 'Fulfilling Activities'}
                    </p>
                    {questionnaireData.passions.activities.length > 0 ? (
                      <div className="flex flex-wrap gap-1.5">
                        {questionnaireData.passions.activities.map((act, i) => (
                          <span key={i} className="px-2.5 py-1 rounded-lg bg-[var(--color-surface)] text-[var(--color-text-primary)] font-semibold text-xs border border-[var(--color-border-subtle)]">
                            {act}
                          </span>
                        ))}
                      </div>
                    ) : (
                      <p className="text-xs text-[var(--color-text-muted)] italic">
                        {language === 'hi' ? 'कोई निर्दिष्ट नहीं' : 'None specified'}
                      </p>
                    )}
                  </div>
                </div>
              </div>

              {/* Category 2: Superpowers & Strengths */}
              <div className="p-5 rounded-2xl bg-[var(--color-surface-soft)] border border-[var(--color-border-subtle)] space-y-4">
                <div className="flex items-center gap-2 text-amber-600 dark:text-amber-400 font-bold text-xs uppercase tracking-wider border-b border-[var(--color-border-subtle)] pb-2.5">
                  <Star className="w-3.5 h-3.5" />
                  <span>{language === 'hi' ? 'क्षमताएं एवं गुण' : 'Strengths & Attributes'}</span>
                </div>

                <div>
                  <p className="text-xs font-medium text-[var(--color-text-secondary)] mb-1.5">
                    {language === 'hi' ? 'स्वयं बताई गई क्षमताएं' : 'Self-Reported Strengths'}
                  </p>
                  {questionnaireData.talents.strengths.length > 0 ? (
                    <div className="flex flex-wrap gap-1.5">
                      {questionnaireData.talents.strengths.map((str, i) => (
                        <span key={i} className="px-2.5 py-1 rounded-lg bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 font-semibold text-xs border border-amber-200 dark:border-amber-800/60">
                          {str}
                        </span>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-[var(--color-text-muted)] italic">
                      {language === 'hi' ? 'कोई निर्दिष्ट नहीं' : 'None specified'}
                    </p>
                  )}
                </div>
              </div>

              {/* Category 3: Work Style & Mindset */}
              <div className="p-5 rounded-2xl bg-[var(--color-surface-soft)] border border-[var(--color-border-subtle)] space-y-4">
                <div className="flex items-center gap-2 text-violet-600 dark:text-violet-400 font-bold text-xs uppercase tracking-wider border-b border-[var(--color-border-subtle)] pb-2.5">
                  <Zap className="w-3.5 h-3.5" />
                  <span>{language === 'hi' ? 'कार्य शैली एवं दृष्टिकोण' : 'Work Style & Mindset'}</span>
                </div>

                <div className="space-y-3 text-xs">
                  <div>
                    <p className="text-xs font-medium text-[var(--color-text-secondary)] mb-1">
                      {language === 'hi' ? 'आदर्श परिवेश' : 'Ideal Environment'}
                    </p>
                    <div className="p-2.5 rounded-xl bg-[var(--color-surface)] border border-[var(--color-border-subtle)] font-medium text-[var(--color-text-primary)]">
                      {questionnaireData.style.environment}
                    </div>
                  </div>

                  <div>
                    <p className="text-xs font-medium text-[var(--color-text-secondary)] mb-1">
                      {language === 'hi' ? 'चुनौतियों का सामना करने का तरीका' : 'Challenge Approach'}
                    </p>
                    <div className="p-2.5 rounded-xl bg-[var(--color-surface)] border border-[var(--color-border-subtle)] font-medium text-[var(--color-text-primary)]">
                      {questionnaireData.style.challengeApproach}
                    </div>
                  </div>
                </div>
              </div>

              {/* Category 4: Future Career Aspirations */}
              <div className="p-5 rounded-2xl bg-[var(--color-surface-soft)] border border-[var(--color-border-subtle)] space-y-4">
                <div className="flex items-center gap-2 text-blue-600 dark:text-blue-400 font-bold text-xs uppercase tracking-wider border-b border-[var(--color-border-subtle)] pb-2.5">
                  <Target className="w-3.5 h-3.5" />
                  <span>{language === 'hi' ? 'करियर आकांक्षाएं' : 'Career Aspirations'}</span>
                </div>

                <div className="space-y-3">
                  <div>
                    <p className="text-xs font-medium text-[var(--color-text-secondary)] mb-1.5">
                      {language === 'hi' ? 'रोमांचक करियर क्षेत्र' : 'Exciting Career Fields'}
                    </p>
                    {questionnaireData.aspirations.careerPaths.length > 0 ? (
                      <div className="flex flex-wrap gap-1.5">
                        {questionnaireData.aspirations.careerPaths.map((cp, i) => (
                          <span key={i} className="px-2.5 py-1 rounded-lg bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 font-semibold text-xs border border-blue-200 dark:border-blue-800/60">
                            {cp}
                          </span>
                        ))}
                      </div>
                    ) : (
                      <p className="text-xs text-[var(--color-text-muted)] italic">
                        {language === 'hi' ? 'कोई निर्दिष्ट नहीं' : 'None specified'}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <p className="text-xs text-[var(--color-text-muted)] italic py-6 text-center">
              {language === 'hi'
                ? 'विद्यार्थी द्वारा खोज प्रश्नावली अभी तक पूरी नहीं की गई है।'
                : 'Discovery questionnaire not completed by student yet.'}
            </p>
          )}
        </div>

        {/* Aptitude & Reasoning Challenge Section */}
        <div className="bg-[var(--color-surface)] rounded-2xl p-6 sm:p-8 border border-[var(--color-border-subtle)] shadow-xs space-y-6 transition-colors">
          <div className="flex items-center justify-between border-b border-[var(--color-border-subtle)] pb-4">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-violet-50 dark:bg-violet-950/40 text-violet-600 dark:text-violet-400 flex items-center justify-center border border-violet-200 dark:border-violet-800/60">
                <Brain className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-lg font-[var(--font-heading)] text-[var(--color-text-primary)]">
                  {language === 'hi' ? 'चिंतन चुनौती परिणाम' : 'Thinking Challenge Results'}
                </h2>
                <p className="text-xs text-[var(--color-text-secondary)]">
                  {language === 'hi' ? 'तर्क, विचार और समस्या-समाधान मेट्रिक्स' : 'Logic, reasoning, and problem-solving metrics'}
                </p>
              </div>
            </div>
            <StatusBadge status={student.assessmentStatus} size="sm" />
          </div>

          {assessmentData ? (
            <div className="space-y-6">
              <div className="p-5 rounded-2xl bg-[var(--color-surface-soft)] border border-[var(--color-border-subtle)] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div>
                  <span className="text-xs font-bold text-[var(--color-text-secondary)] uppercase tracking-wider block">
                    {language === 'hi' ? 'कुल प्राप्तांक' : 'Overall Score'}
                  </span>
                  <div className="text-3xl font-[var(--font-heading)] text-[var(--color-text-primary)] mt-1">
                    {assessmentData.score} / {assessmentData.totalQuestions} <span className="text-sm font-semibold text-[var(--color-text-secondary)]">({assessmentData.percent}%)</span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setShowAssessmentQuestions(!showAssessmentQuestions)}
                  className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[var(--color-surface)] border border-[var(--color-border-subtle)] text-xs font-semibold text-[var(--color-text-primary)] hover:bg-[var(--color-border-subtle)] transition-colors cursor-pointer"
                >
                  <span>
                    {showAssessmentQuestions
                      ? language === 'hi' ? 'विवरण छिपाएं' : 'Hide Breakdown'
                      : language === 'hi' ? 'प्रश्नों का विवरण देखें' : 'View Question Breakdown'}
                  </span>
                  {showAssessmentQuestions ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                </button>
              </div>

              {/* Collapsible Question Breakdown */}
              {showAssessmentQuestions && (
                <div className="space-y-3 pt-2">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--color-text-secondary)]">
                    {language === 'hi' ? 'प्रश्नों का विवरण' : 'Question Breakdown'}
                  </h3>
                  <div className="space-y-3">
                    {assessmentData.questionDetails.map((q, idx) => (
                      <div key={q.id} className="p-4 rounded-xl bg-[var(--color-surface-soft)] border border-[var(--color-border-subtle)] space-y-2.5">
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--color-text-secondary)]">{q.categoryLabel}</span>
                            <p className="text-xs font-semibold text-[var(--color-text-primary)] mt-0.5">
                              {idx + 1}. {q.question}
                            </p>
                          </div>
                          {q.isCorrect ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 text-xs font-semibold border border-emerald-200 dark:border-emerald-800/60 shrink-0">
                              <CheckCircle2 className="w-3.5 h-3.5" /> {language === 'hi' ? 'सही' : 'Correct'}
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 text-xs font-semibold border border-rose-200 dark:border-rose-800/60 shrink-0">
                              <XCircle className="w-3.5 h-3.5" /> {language === 'hi' ? 'गलत' : 'Incorrect'}
                            </span>
                          )}
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                          <div className="p-2.5 rounded-lg bg-[var(--color-surface)] border border-[var(--color-border-subtle)]">
                            <span className="text-[var(--color-text-secondary)]">
                              {language === 'hi' ? 'विद्यार्थी का चयन: ' : 'Student Selected: '}
                            </span>
                            <strong className={q.isCorrect ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}>{q.selectedAnswer}</strong>
                          </div>
                          <div className="p-2.5 rounded-lg bg-[var(--color-surface)] border border-[var(--color-border-subtle)]">
                            <span className="text-[var(--color-text-secondary)]">
                              {language === 'hi' ? 'सही उत्तर: ' : 'Correct Answer: '}
                            </span>
                            <strong className="text-[var(--color-text-primary)]">{q.correctAnswer}</strong>
                          </div>
                        </div>

                        {q.explanation && (
                          <div className="p-3 rounded-lg bg-blue-50/70 dark:bg-blue-950/30 border border-blue-200/60 dark:border-blue-800/40 text-xs flex items-start gap-2.5">
                            <Lightbulb className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0 mt-0.5" />
                            <div className="space-y-0.5">
                              <span className="font-bold text-blue-700 dark:text-blue-300">
                                {language === 'hi' ? 'उत्तर की व्याख्या: ' : 'Explanation: '}
                              </span>
                              <p className="text-[var(--color-text-secondary)] leading-relaxed">{q.explanation}</p>
                            </div>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <p className="text-xs text-[var(--color-text-muted)] italic py-6 text-center">
              {language === 'hi' ? 'विद्यार्थी द्वारा चुनौती अभी तक पूरी नहीं की गई है।' : 'Challenge not completed by student yet.'}
            </p>
          )}
        </div>

        {/* Educator Feedback Summary Section */}
        <div className="bg-[var(--color-surface)] rounded-2xl p-6 sm:p-8 border border-[var(--color-border-subtle)] shadow-xs space-y-5 transition-colors">
          <div className="flex items-center justify-between border-b border-[var(--color-border-subtle)] pb-4">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400 flex items-center justify-center border border-amber-200 dark:border-amber-800/60">
                <Award className="w-4 h-4" />
              </div>
              <h2 className="text-lg font-[var(--font-heading)] text-[var(--color-text-primary)]">
                {language === 'hi' ? 'शिक्षक मार्गदर्शन एवं अवलोकन' : 'Educator Guidance & Notes'}
              </h2>
            </div>
            <StatusBadge status={student.feedbackStatus} size="sm" />
          </div>

          {student.teacherFeedback ? (
            <div className="space-y-4 pt-1">
              <div className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/60 text-emerald-800 dark:text-emerald-200 text-xs font-semibold flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <CheckCircle className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                  <span>{language === 'hi' ? 'शिक्षक अवलोकन पूर्ण' : 'Educator Observations Complete'}</span>
                </div>
                {isTeacher && <Link
                  href={`/teacher/counselling/students/${student.id}/feedback`}
                  className="text-xs font-bold text-[var(--color-primary)] hover:underline"
                >
                  {language === 'hi' ? 'अवलोकन संपादित करें' : 'Edit Observations'}
                </Link>}
              </div>

              {student.teacherFeedback.ratings && student.teacherFeedback.ratings.length > 0 && (
                <div className="p-4 rounded-xl bg-[var(--color-surface-soft)] border border-[var(--color-border-subtle)] space-y-3">
                  <span className="font-bold text-xs text-[var(--color-text-secondary)] uppercase tracking-wider block">
                    {language === 'hi' ? 'अवलोकित रेटिंग एवं व्यवहार लक्षण' : 'Observed Ratings & Behavioral Traits'}
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {student.teacherFeedback.ratings.map((rItem) => {
                      const qDef = teacherFeedbackQuestions.find((q) => q.id === rItem.questionId);
                      if (!qDef) return null;
                      const qText = language === 'hi' && qDef.questionHi ? qDef.questionHi : qDef.question;
                      return (
                        <div key={rItem.questionId} className="p-3 rounded-xl bg-[var(--color-surface)] border border-[var(--color-border-subtle)] flex items-center justify-between text-xs gap-2">
                          <span className="font-semibold text-[var(--color-text-primary)] leading-tight">{qText}</span>
                          <span className="px-2.5 py-1 rounded-lg font-extrabold text-xs bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-700/60 shrink-0">
                            {rItem.rating === 'N/O' ? 'N/O' : `${rItem.rating} / 5`}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {student.teacherFeedback.strongestAreas && student.teacherFeedback.strongestAreas.length > 0 && (
                <div className="p-4 rounded-xl bg-[var(--color-surface-soft)] border border-[var(--color-border-subtle)] text-xs space-y-2">
                  <span className="font-bold text-[var(--color-text-secondary)] uppercase tracking-wider block">
                    {language === 'hi' ? 'सबसे मजबूत अवलोकित क्षेत्र' : 'Strongest Observed Areas'}
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {getTeacherAreaLabels('tf8', student.teacherFeedback.strongestAreas, language).map((label, i) => (
                      <span key={i} className="px-2.5 py-1 rounded-lg bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 font-semibold border border-blue-200 dark:border-blue-800/60">
                        {label}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {student.teacherFeedback.interestedAreas && student.teacherFeedback.interestedAreas.length > 0 && (
                <div className="p-4 rounded-xl bg-[var(--color-surface-soft)] border border-[var(--color-border-subtle)] text-xs space-y-2">
                  <span className="font-bold text-[var(--color-text-secondary)] uppercase tracking-wider block">
                    {language === 'hi' ? 'अवलोकित रुचि के क्षेत्र' : 'Observed Interest Areas'}
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {getTeacherAreaLabels('tf9', student.teacherFeedback.interestedAreas, language).map((label, i) => (
                      <span key={i} className="px-2.5 py-1 rounded-lg bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 font-semibold border border-blue-200 dark:border-blue-800/60">
                        {label}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {student.teacherFeedback.workingStyle && (
                <div className="p-4 rounded-xl bg-[var(--color-surface-soft)] border border-[var(--color-border-subtle)] text-xs space-y-2">
                  <span className="font-bold text-[var(--color-text-secondary)] uppercase tracking-wider block">
                    {language === 'hi' ? 'अवलोकित कार्य शैली' : 'Observed Working Style'}
                  </span>
                  <div className="p-3 rounded-xl bg-[var(--color-surface)] border border-[var(--color-border-subtle)] font-semibold text-[var(--color-text-primary)]">
                    {getTeacherWorkingStyleLabel(student.teacherFeedback.workingStyle, language)}
                  </div>
                </div>
              )}

              {student.teacherFeedback.comment && (
                <div className="p-4 rounded-xl bg-[var(--color-surface-soft)] border border-[var(--color-border-subtle)]">
                  <p className="text-xs font-bold text-[var(--color-text-secondary)] uppercase tracking-wider mb-1.5">
                    {language === 'hi' ? 'शिक्षक टिप्पणी' : 'Educator Comment'}
                  </p>
                  <p className="text-xs font-medium text-[var(--color-text-primary)] leading-relaxed">{student.teacherFeedback.comment}</p>
                </div>
              )}
            </div>
          ) : (
            <div className="text-center py-6 space-y-3">
              <p className="text-xs text-[var(--color-text-secondary)] font-medium">
                {language === 'hi' ? 'इस विद्यार्थी के लिए शिक्षक अवलोकन लंबित है।' : 'Educator observations pending for this student.'}
              </p>
              {isTeacher && <Link
                href={`/teacher/counselling/students/${student.id}/feedback`}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 hover:from-blue-500 hover:to-violet-500 text-white font-semibold text-xs shadow-md shadow-blue-500/20 transition-all"
              >
                <MessageSquarePlus className="w-4 h-4" />
                <span>{language === 'hi' ? 'अभी अवलोकन दर्ज करें' : 'Provide Observations Now'}</span>
              </Link>}
            </div>
          )}
        </div>

        {/* Delete Confirmation Modal */}
        <DeleteStudentModal
          isOpen={isDeleteOpen}
          studentName={student.name}
          accessCode={student.accessCode}
          onClose={() => setIsDeleteOpen(false)}
          onConfirm={handleDeleteConfirm}
          isDeleting={isDeleting}
        />
      </main>
    </div>
  );
}
