import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import { useAuth } from '@/contexts/AuthContext';
import Cookies from 'js-cookie';
const API_URL = import.meta.env.VITE_API_URL;
import {
  BookOpen,
  ListChecks,
  BarChart,
  PlusCircle,
  Users,
  Layers,
  MessageSquare,
  Video,
  Database,
  IdCard,
  Phone,
  Compass,
  FileSpreadsheet,
  TrendingUp,
  Award
} from 'lucide-react';
import SubjectIcon from '@/components/SubjectIcon';
import { tr } from '@/lib/tr';
import { useLanguage } from '@/hooks/useLanguage';

interface TeacherStudent {
  _id?: string;
  studentId?: string;
  name?: string;
  phone?: string;
  class?: string;
}

interface TeacherQuiz {
  _id?: string;
  id?: string;
  quizId?: string;
  title?: string;
  subject?: string;
  questions?: unknown[];
  questionCount?: number;
  attemptedBy?: string[];
}

interface TeacherSession {
  _id?: string;
  id?: string;
  teacherId?: string;
  name?: string;
  teacherName?: string;
  schoolId?: string;
  instituteId?: string;
  role?: string;
}

const unwrapTeacherSession = (raw: string | undefined | null): TeacherSession | null => {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as { teacher?: TeacherSession } & TeacherSession;
    return parsed.teacher || parsed;
  } catch {
    return null;
  }
};

const TeacherDashboard: React.FC = () => {
  useLanguage(); // re-render tr() text when the language is switched
  const { user } = useAuth();
  const [teacherQuizzes, setTeacherQuizzes] = useState<TeacherQuiz[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [studentLoading, setStudentLoading] = useState(false);
  const [showStudentList, setShowStudentList] = useState(false);
  const [enrolledStudents, setEnrolledStudents] = useState<TeacherStudent[]>([]);
  const [studentsByClass, setStudentsByClass] = useState<Record<string, TeacherStudent[]>>({});
  const [averageScore, setAverageScore] = useState<number | null>(null);
  const [averageScoreLoading, setAverageScoreLoading] = useState(true);

  // Teacher data from cookies
  const [teacherId, setTeacherId] = useState("");
  const [teacherName, setTeacherName] = useState("");
  const [schoolId, setSchoolId] = useState("");
  const [teacherData, setTeacherData] = useState<TeacherSession | null>(null);

  // Fetch quizzes created by the teacher
  useEffect(() => {
    const fetchTeacherQuizzes = async () => {
      let teacherInfo = unwrapTeacherSession(Cookies.get("teacher"));

      if (!teacherInfo) {
        const teacherFromStorage = localStorage.getItem('teacher');
        const currentUser = localStorage.getItem('currentUser');
        teacherInfo = unwrapTeacherSession(teacherFromStorage);

        if (!teacherInfo) {
          const parsedCurrentUser = unwrapTeacherSession(currentUser);
          if (parsedCurrentUser?.role === 'teacher' || parsedCurrentUser?.teacherId) {
            teacherInfo = parsedCurrentUser;
          }
        }
      }

      if (!teacherInfo) {
        setError('Teacher session not found. Please login again.');
        setLoading(false);
        return;
      }

      try {
        // Extract all teacher information from available session data
        setTeacherId(teacherInfo.teacherId || teacherInfo.id || "");
        setTeacherName(teacherInfo.name || teacherInfo.teacherName || "");
        setSchoolId(teacherInfo.schoolId || teacherInfo.instituteId || "");
        setTeacherData(teacherInfo);

        console.log('Teacher data from session:', teacherInfo);

        const teacherIdFromCookie = teacherInfo.teacherId || teacherInfo.id;

        if (!teacherIdFromCookie) {
          throw new Error('Teacher ID not found in session data');
        }

        const [quizResponse, studentResponse, statsResponse] = await Promise.all([
          fetch(`${API_URL}/teachers/${teacherIdFromCookie}/quizzes`),
          fetch(`${API_URL}/teachers/${teacherIdFromCookie}/students`),
          fetch(`${API_URL}/teachers/${teacherIdFromCookie}/stats`),
        ]);

        if (statsResponse.ok) {
          const statsData = await statsResponse.json();
          setAverageScore(typeof statsData.averageScore === "number" ? statsData.averageScore : null);
        }
        setAverageScoreLoading(false);

        if (!quizResponse.ok) {
          throw new Error(`HTTP error! status: ${quizResponse.status}`);
        }

        const data = await quizResponse.json();
        console.log('API Response:', data); // Debug log to see the structure
        setTeacherQuizzes(Array.isArray(data) ? data : []);

        if (studentResponse.ok) {
          const studentData = await studentResponse.json();
          setEnrolledStudents(Array.isArray(studentData.students) ? studentData.students : []);
          setStudentsByClass(studentData.groupedByClass || {});
        }
      } catch (err: unknown) {
        const message = err instanceof Error ? err.message : 'Unknown error';
        setError(`Failed to fetch quizzes: ${message}`);
        console.error('Error fetching teacher quizzes:', err);
      } finally {
        setLoading(false);
        setStudentLoading(false);
        setAverageScoreLoading(false);
      }
    };

    setStudentLoading(true);
    fetchTeacherQuizzes();
  }, []);

  const totalAttempts = teacherQuizzes.reduce((sum, quiz) => {
    return sum + (Array.isArray(quiz.attemptedBy) ? quiz.attemptedBy.length : 0);
  }, 0);

  const statsData = [
    {
      title: tr("Total Students"),
      value: studentLoading ? "..." : enrolledStudents.length.toString(),
      icon: <Users className="h-8 w-8 text-edu-blue" />,
      description: tr("Enrolled in your classes"),
      onClick: () => setShowStudentList((value) => !value),
    },
    {
      title: tr("Total Quizzes"),
      value: loading ? "..." : teacherQuizzes.length.toString(),
      icon: <ListChecks className="h-8 w-8 text-edu-green" />,
      description: tr("Created by you"),
    },
    {
      title: tr("Quiz Attempts"),
      value: loading ? "..." : totalAttempts.toString(),
      icon: <BookOpen className="h-8 w-8 text-edu-yellow" />,
      description: tr("By your students"),
    },
    {
      title: tr("Avg. Score"),
      value: averageScoreLoading ? "..." : averageScore !== null ? `${averageScore}%` : "N/A",
      icon: <BarChart className="h-8 w-8 text-edu-purple" />,
      description: averageScore !== null ? tr("Across all submitted quizzes") : tr("No submissions yet"),
    },
  ];

  // Mock data for subject stats
  const subjectStats = [
    { subject: 'mathematics', name: 'Mathematics', attempted: 25, avgScore: 72 },
    { subject: 'science', name: 'Science', attempted: 18, avgScore: 65 },
    { subject: 'social', name: 'Social Science', attempted: 12, avgScore: 80 },
    { subject: 'mat', name: 'Mental Ability', attempted: 8, avgScore: 60 },
  ];

  return (
    <div className="glass-page-bg flex flex-col min-h-screen">
      <Header />

      <main className="flex-1 py-6 md:py-8">
        <div className="edu-container">
          <div className="mb-8">
            <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">
              {tr("Welcome, ")}{teacherName || user?.name || tr("Teacher")}!
            </h1>
          </div>


          {/* Stats Overview Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-12">
            {statsData.map((stat, i) => (
              <Card
                key={i}
                className={`glass-card border-0 ${stat.onClick ? 'cursor-pointer' : ''}`}
                onClick={stat.onClick}
              >
                <CardHeader className="pb-2">
                  <div className="flex justify-between items-start">
                    <CardTitle className="text-lg">{stat.title}</CardTitle>
                    {stat.icon}
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="flex items-baseline">
                    <p className="text-3xl font-bold">{stat.value}</p>
                  </div>
                  <p className="text-sm text-muted-foreground mt-1">{stat.description}</p>
                </CardContent>
              </Card>
            ))}
          </div>

          {showStudentList && (
            <Card className="glass-card mb-12 border-0">
              <CardHeader>
                <CardTitle>{tr("Enrolled Students")}</CardTitle>
                <CardDescription>{tr("Students grouped by class for your assigned classes")}</CardDescription>
              </CardHeader>
              <CardContent>
                {studentLoading ? (
                  <p className="text-muted-foreground">{tr("Loading students...")}</p>
                ) : Object.keys(studentsByClass).length === 0 ? (
                  <p className="text-muted-foreground">{tr("No enrolled students found for your classes.")}</p>
                ) : (
                  <div className="space-y-5">
                    {Object.keys(studentsByClass).sort().map((className) => (
                      <div key={className}>
                        <div className="flex items-center gap-2 border-b pb-2 mb-3">
                          <Layers className="h-4 w-4 text-edu-blue" />
                          <h3 className="font-semibold">{tr("Class ")}{className}</h3>
                          <span className="text-sm text-muted-foreground">
                            ({studentsByClass[className].length} {tr(" students)")}</span>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                          {studentsByClass[className].map((student) => (
                            <div
                              key={student.studentId || student._id}
                              className="rounded-md border bg-white p-3"
                            >
                              <p className="font-medium text-gray-900">{student.name || tr("Unnamed student")}</p>
                              <div className="mt-2 grid gap-1 text-sm text-gray-600">
                                <span className="flex items-center gap-2">
                                  <IdCard className="h-4 w-4" />
                                  {student.studentId || tr("No ID")}
                                </span>
                                <span className="flex items-center gap-2">
                                  <Phone className="h-4 w-4" />
                                  {student.phone || 'N/A'}
                                </span>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          {/* Main Actions */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-12">

            <Card className="glass-card border-0 ring-1 ring-emerald-500/20 flex flex-col justify-between">
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div>
                    <CardTitle className="text-xl mb-1">{tr("Unit Test & Exam Marksheets")}</CardTitle>
                    <CardDescription>{tr("Unit tests, term exams and class tests for your classes")}</CardDescription>
                  </div>
                  <FileSpreadsheet className="h-8 w-8 text-emerald-600 shrink-0" />
                </div>
              </CardHeader>
              <CardContent className="flex-1">
                <p className="text-sm text-gray-500">
                  {tr("Enter, edit, and analyze Unit Test and Quarterly marks directly on the platform without manual spreadsheets. Live calculation, action-needed diagnostics, division tracking, and official export.")}</p>
              </CardContent>
              <CardFooter>
                <Link to="/teacher/exam-results" className="w-full">
                  <Button variant="outline" className="w-full border-emerald-600 text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-950/20">
                    {tr("Open Marksheet Manager")}</Button>
                </Link>
              </CardFooter>
            </Card>

            <Card className="glass-card border-0 ring-1 ring-indigo-500/20 flex flex-col justify-between">
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div>
                    <CardTitle className="text-xl mb-1">{tr("Class Performance Analytics")}</CardTitle>
                    <CardDescription>{tr("Subject mastery radar & student support roster")}</CardDescription>
                  </div>
                  <TrendingUp className="h-8 w-8 text-indigo-600 shrink-0" />
                </div>
              </CardHeader>
              <CardContent className="flex-1">
                <p className="text-sm text-gray-500">
                  {tr("Subject mastery spider radar charts, longitudinal multi-term progression, subject benchmarks, and detailed student support rosters.")}</p>
              </CardContent>
              <CardFooter>
                <Link to="/teacher/class-analytics" className="w-full">
                  <Button variant="outline" className="w-full border-indigo-600 text-indigo-600 hover:bg-indigo-50 dark:hover:bg-indigo-950/20">
                    {tr("Open Performance Analytics")}</Button>
                </Link>
              </CardFooter>
            </Card>

            <Card className="glass-card border-0 ring-1 ring-edu-green/20 flex flex-col justify-between">
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div>
                    <CardTitle className="text-xl mb-1">{tr("Manage Classes")}</CardTitle>
                    <CardDescription>{tr("Create classes and manage students")}</CardDescription>
                  </div>
                  <Layers className="h-8 w-8 text-edu-green shrink-0" />
                </div>
              </CardHeader>
              <CardContent className="flex-1">
                <p className="text-sm text-gray-500">
                  {tr("Create and manage your classes by subject. Add or remove students from each class.")}</p>
              </CardContent>
              <CardFooter>
                <Link to="/teacher/manage-classes" className="w-full">
                  <Button variant="outline" className="w-full border-edu-green text-edu-green hover:bg-edu-green/10">
                    {tr("Manage Classes")}</Button>
                </Link>
              </CardFooter>
            </Card>

            <Card className="glass-card border-0 ring-1 ring-edu-purple/20 flex flex-col justify-between">
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div>
                    <CardTitle className="text-xl mb-1">{tr("Quiz Analytics")}</CardTitle>
                    <CardDescription>{tr("View performance reports and statistics")}</CardDescription>
                  </div>
                  <BarChart className="h-8 w-8 text-edu-purple shrink-0" />
                </div>
              </CardHeader>
              <CardContent className="flex-1">
                <p className="text-sm text-gray-500">
                  {tr("See detailed analytics on student performance, question difficulty, and more for each quiz you've created.")}</p>
              </CardContent>
              <CardFooter>
                <Link to="/teacher/analytics" className="w-full">
                  <Button variant="outline" className="w-full border-edu-purple text-edu-purple hover:bg-edu-purple/10">
                    {tr("View Analytics")}</Button>
                </Link>
              </CardFooter>
            </Card>

            <Card className="glass-card border-0 ring-1 ring-orange-500/20 flex flex-col justify-between">
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div>
                    <CardTitle className="text-xl mb-1">{tr("Give Feedback")}</CardTitle>
                    <CardDescription>{tr("Provide feedback on school forms")}</CardDescription>
                  </div>
                  <MessageSquare className="h-8 w-8 text-orange-600 shrink-0" />
                </div>
              </CardHeader>
              <CardContent className="flex-1">
                <p className="text-sm text-gray-500">
                  {tr("View and submit feedback forms created by your school administration.")}</p>
              </CardContent>
              <CardFooter>
                <Link to="/teacher/give-feedback" className="w-full">
                  <Button variant="outline" className="w-full border-orange-600 text-orange-600 hover:bg-orange-50">
                    {tr("Give Feedback")}</Button>
                </Link>
              </CardFooter>
            </Card>

            <Card className="glass-card border-0 ring-1 ring-teal-500/20 flex flex-col justify-between">
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div>
                    <CardTitle className="text-xl mb-1">{tr("Question Bank")}</CardTitle>
                    <CardDescription>{tr("Browse all questions in the database")}</CardDescription>
                  </div>
                  <Database className="h-8 w-8 text-teal-600 shrink-0" />
                </div>
              </CardHeader>
              <CardContent className="flex-1">
                <p className="text-sm text-gray-500">
                  {tr("View all questions stored in the database along with their options and correct answers.")}</p>
              </CardContent>
              <CardFooter>
                <Link to="/teacher/all-questions" className="w-full">
                  <Button variant="outline" className="w-full border-teal-600 text-teal-600 hover:bg-teal-50">
                    {tr("View Questions")}</Button>
                </Link>
              </CardFooter>
            </Card>

            <Card className="glass-card border-0 ring-1 ring-indigo-500/20 flex flex-col justify-between">
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div>
                    <CardTitle className="text-xl mb-1">{tr("Career Counselling")}</CardTitle>
                    <CardDescription>{tr("Student discovery & teacher evaluations")}</CardDescription>
                  </div>
                  <Compass className="h-8 w-8 text-indigo-600 shrink-0" />
                </div>
              </CardHeader>
              <CardContent className="flex-1">
                <p className="text-sm text-gray-500">
                  {tr("Review student self-discovery & aptitude progress, submit 12-item behavioral evaluations, and recommend stream pathways.")}</p>
              </CardContent>
              <CardFooter>
                <Link to="/teacher/counselling" className="w-full">
                  <Button variant="outline" className="w-full border-indigo-600 text-indigo-600 hover:bg-indigo-50">
                    {tr("Open Counselling Roster")}</Button>
                </Link>
              </CardFooter>
            </Card>
          </div>

          {/* Enhanced Quiz System - New Features */}
          <div className="mb-6">
            <h2 className="text-2xl font-bold mb-4 flex items-center gap-2">
              <span className="bg-gradient-to-r from-blue-600 to-purple-600 text-white px-3 py-1 rounded-full text-sm">{tr("NEW")}</span>
              {tr("Enhanced Quiz System")}</h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-12">
            <Card className="glass-card border-0 ring-1 ring-blue-500/20">
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div>
                    <CardTitle className="text-xl mb-1 flex items-center gap-2">
                      <PlusCircle className="h-6 w-6 text-blue-600" />
                      {tr("Quiz Creator")}</CardTitle>
                    <CardDescription>{tr("Comprehensive quizzes with multiple question types")}</CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <ul className="text-sm text-gray-600 space-y-2">
                  <li className="flex items-center gap-2">
                    <span className="text-green-500 font-bold">✓</span>
                    {tr("Access 1000s of bank questions")}</li>
                  <li className="flex items-center gap-2">
                    <span className="text-green-500 font-bold">✓</span>
                    {tr("Contest-style with start/end times")}</li>
                  <li className="flex items-center gap-2">
                    <span className="text-green-500 font-bold">✓</span>
                    {tr("Mix MCQ, Audio, Video, Puzzle questions")}</li>
                </ul>
              </CardContent>
              <CardFooter>
                <Link to="/teacher/create-quiz-new" className="w-full">
                  <Button className="w-full bg-blue-600 hover:bg-blue-700">
                    {tr("Create Quiz")}</Button>
                </Link>
              </CardFooter>
            </Card>

            <Card className="glass-card border-0 ring-1 ring-purple-500/20">
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div>
                    <CardTitle className="text-xl mb-1 flex items-center gap-2">
                      <BarChart className="h-6 w-6 text-purple-600" />
                      {tr("Comprehensive Analytics")}</CardTitle>
                    <CardDescription>{tr("Detailed student performance analysis")}</CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <ul className="text-sm text-gray-600 space-y-2">
                  <li className="flex items-center gap-2">
                    <span className="text-green-500">✓</span>
                    {tr("Student-wise performance metrics")}</li>
                  <li className="flex items-center gap-2">
                    <span className="text-green-500">✓</span>
                    {tr("Comparative analysis & rankings")}</li>
                  <li className="flex items-center gap-2">
                    <span className="text-green-500">✓</span>
                    {tr("Performance distribution charts")}</li>
                  <li className="flex items-center gap-2">
                    <span className="text-green-500">✓</span>
                    {tr("Time taken & submission stats")}</li>
                </ul>
              </CardContent>
              <CardFooter>
                <Link to="/teacher/quiz-analytics" className="w-full">
                  <Button variant="outline" className="w-full border-purple-600 text-purple-600 hover:bg-purple-50">
                    {tr("View Analytics")}</Button>
                </Link>
              </CardFooter>
            </Card>

          </div>

          {/* Subject Stats */}
          {/* <div className="mb-12">
            <h2 className="text-2xl font-bold mb-4">Subject Performance</h2>
            
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              {subjectStats.map((subject, index) => (
                <Card key={index}>
                  <CardHeader className="pb-2">
                    <div className="flex items-center space-x-2">
                      <SubjectIcon subject={subject.subject} />
                      <CardTitle className="text-lg">{subject.name}</CardTitle>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span>Quiz Attempts:</span>
                      <span className="font-medium">{subject.attempted}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span>Avg. Score:</span>
                      <span className="font-medium">{subject.avgScore}%</span>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-2.5 mt-1">
                      <div 
                        className="h-2.5 rounded-full bg-edu-blue"
                        style={{ width: `${subject.avgScore}%` }}
                      ></div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div> */}

          {/* Recent Quizzes */}
          <div>
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
              <h2 className="text-2xl font-bold">{tr("Your Quizzes")}</h2>
              <Link to="/teacher/create-quiz-new">
                <Button size="sm">
                  <PlusCircle className="h-4 w-4 mr-2" />
                  {tr("New Quiz")}</Button>
              </Link>
            </div>

            {loading ? (
              <Card className="glass-card border-0">
                <CardContent className="py-12">
                  <div className="text-center">
                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-edu-blue mx-auto mb-4"></div>
                    <p className="text-muted-foreground">{tr("Loading your quizzes...")}</p>
                  </div>
                </CardContent>
              </Card>
            ) : error ? (
              <Card className="glass-card border-0">
                <CardContent className="py-12">
                  <div className="text-center">
                    <div className="text-red-500 mb-4">⚠️</div>
                    <h3 className="text-xl font-medium text-gray-900 mb-2">
                      {tr("Error Loading Quizzes")}</h3>
                    <p className="text-muted-foreground mb-6">
                      {error}
                    </p>
                    <Button onClick={() => window.location.reload()}>
                      {tr("Try Again")}</Button>
                  </div>
                </CardContent>
              </Card>
            ) : teacherQuizzes.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {teacherQuizzes.map((quiz, idx) => (
                  <Card key={quiz.id || quiz._id || idx}>
                    <CardHeader className="pb-3">
                      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <SubjectIcon subject={quiz.subject || tr("general")} size={20} />
                          <CardTitle className="text-lg truncate">{quiz.title || quiz.quizId || tr("Untitled Quiz")}</CardTitle>
                        </div>
                        <div className="bg-primary/10 text-primary text-xs py-1 px-2 rounded">
                          {tr("ID: ")}{quiz.quizId || quiz.id || quiz._id || 'N/A'}
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent className="pb-4">
                      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-sm">
                        <div className="flex items-center gap-2">
                          <Layers className="h-4 w-4 text-muted-foreground" />
                          <span>{quiz.questions?.length || quiz.questionCount || 0} {tr(" questions")}</span>
                        </div>
                        <div>
                          <span className="text-muted-foreground">{quiz.attemptedBy?.length} {tr(" attempts")}</span>
                        </div>
                      </div>
                    </CardContent>
                    <CardFooter className="border-t pt-4">
                      <div className="w-full flex flex-col sm:flex-row gap-2 sm:justify-between">
                        <Link to={`/teacher/quiz-analytics/${quiz.quizId}`}>
                          <Button variant="outline" size="sm" className="w-full sm:w-auto">
                            <BarChart className="h-4 w-4 mr-2" />
                            {tr("Analytics")}</Button>
                        </Link>

                        <Link to={`/teacher/quiz-details/${quiz.quizId || quiz.id || quiz._id}`}>
                          <Button size="sm" className="w-full sm:w-auto">{tr("View Details")}</Button>
                        </Link>
                      </div>
                    </CardFooter>
                  </Card>
                ))}
              </div>
            ) : (
              <Card className="glass-card border-0">
                <CardContent className="py-12">
                  <div className="text-center">
                    <ListChecks className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                    <h3 className="text-xl font-medium text-gray-900 mb-2">
                      {tr("No quizzes yet")}</h3>
                    <p className="text-muted-foreground mb-6">
                      {tr("Create your first quiz to get started")}</p>
                    <Link to="/teacher/create-quiz-new">
                      <Button>{tr("Create Your First Quiz")}</Button>
                    </Link>
                  </div>
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
};

export default TeacherDashboard;
