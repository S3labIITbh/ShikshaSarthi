import React, { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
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
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import Cookies from "js-cookie";
import { useLanguage } from "@/hooks/useLanguage";
import {
  ArrowLeft,
  Compass,
  CheckCircle2,
  Clock,
  User,
  Search,
  Filter,
  Award,
  ChevronRight,
  BrainCircuit,
  BookOpen,
  BarChart3,
} from "lucide-react";

const API_URL = import.meta.env.VITE_API_URL || "";

interface RosterStudent {
  studentId: string;
  name: string;
  class: string;
  schoolId: string;
  profilePhoto?: string;
  questionnaireStatus: string;
  assessmentStatus: string;
  assessmentScore?: number | null;
  feedbackStatus: string;
  evaluatedAt?: string | null;
}

const TeacherCounsellingRoster: React.FC = () => {
  const [students, setStudents] = useState<RosterStudent[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedClass, setSelectedClass] = useState("all");
  const navigate = useNavigate();
  const [teacherId, setTeacherId] = useState("");
  const { language } = useLanguage();
  const isHindi = language === "hi";

  useEffect(() => {
    // Resolve teacher session
    let tInfo: any = null;
    const cookieRaw = Cookies.get("teacher");
    if (cookieRaw) {
      try {
        const parsed = JSON.parse(cookieRaw);
        tInfo = parsed.teacher || parsed;
      } catch (e) {}
    }
    if (!tInfo) {
      const storageRaw = localStorage.getItem("teacher");
      if (storageRaw) {
        try {
          const parsed = JSON.parse(storageRaw);
          tInfo = parsed.teacher || parsed;
        } catch (e) {}
      }
    }
    if (!tInfo) {
      const currentRaw = localStorage.getItem("currentUser");
      if (currentRaw) {
        try {
          tInfo = JSON.parse(currentRaw);
        } catch (e) {}
      }
    }
    if (!tInfo) {
      const userRaw = localStorage.getItem("user");
      if (userRaw) {
        try {
          const parsed = JSON.parse(userRaw);
          tInfo = parsed.user || parsed;
        } catch (e) {}
      }
    }

    // Only a real teacher session may use this page; never fall back to a demo teacher.
    const tId = tInfo?.teacherId || "";
    if (!tId) {
      navigate("/login");
      return;
    }
    setTeacherId(tId);
    axios
      .get(`${API_URL}/api/counselling/teacher/${encodeURIComponent(tId)}/students`)
      .then((res) => {
        if (Array.isArray(res.data?.students)) {
          setStudents(res.data.students);
        }
      })
      .catch((err) => {
        console.error("Failed to load teacher counselling roster:", err);
      })
      .finally(() => {
        setLoading(false);
      });
  }, []);

  const uniqueClasses = Array.from(
    new Set(students.map((s) => s.class).filter((c) => c && c !== "-"))
  ).sort();

  const filteredStudents = students.filter((s) => {
    const matchesClass = selectedClass === "all" || s.class === selectedClass;
    const q = searchQuery.toLowerCase().trim();
    const matchesSearch =
      !q ||
      (s.name || '').toLowerCase().includes(q) ||
      (s.studentId || '').toLowerCase().includes(q);
    return matchesClass && matchesSearch;
  });

  return (
    <div className="glass-page-bg flex flex-col min-h-screen">
      <Header />

      <main className="flex-1 py-6 md:py-10">
        <div className="edu-container max-w-6xl">
          {/* Top Bar */}
          <div className="mb-6 flex items-center justify-between">
            <Link
              to="/teacher"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-gray-600 hover:text-edu-blue transition-colors"
            >
              <ArrowLeft className="h-4 w-4" />
              {isHindi ? "शिक्षक डैशबोर्ड पर वापस जाएं" : "Back to Teacher Dashboard"}
            </Link>
            <div className="flex items-center gap-2">
              <Link to="/teacher/counselling/analytics">
                <Button size="sm" variant="outline" className="gap-2 border-indigo-300 text-indigo-700 hover:bg-indigo-50 font-semibold">
                  <BarChart3 className="h-4 w-4" />
                  {isHindi ? "समग्र एनालिटिक्स व स्ट्रीम मैट्रिक्स" : "Cohort Analytics & Matrix"}
                </Button>
              </Link>
              <Badge className="bg-indigo-600 text-white">
                {students.length} {isHindi ? "कुल विद्यार्थी" : "Total Students"}
              </Badge>
            </div>
          </div>

          {/* Header Banner */}
          <div className="rounded-2xl bg-gradient-to-r from-indigo-800 via-blue-800 to-purple-900 text-white p-6 sm:p-8 shadow-xl mb-8">
            <div className="max-w-3xl">
              <div className="inline-flex items-center gap-2 rounded-full bg-white/20 px-3 py-1 text-xs font-semibold backdrop-blur-md mb-3 text-cyan-200">
                <Compass className="h-4 w-4 text-cyan-300" />
                {isHindi ? "करियर एवं परामर्श मूल्यांकन पोर्टल" : "Career Discovery & Teacher Evaluation"}
              </div>
              <h1 className="text-2xl sm:text-3xl font-extrabold mb-2">
                {isHindi ? "कक्षा विद्यार्थी परामर्श रोस्टर" : "Student Counselling Roster & Evaluations"}
              </h1>
              <p className="text-blue-100 text-xs sm:text-sm leading-relaxed">
                {isHindi
                  ? "अपनी कक्षा के विद्यार्थियों की आत्म-खोज प्रश्नावली और बुद्धि परीक्षण की प्रगति देखें, एवं प्रत्येक विद्यार्थी के लिए 12-बिंदु मूल्यांकन और मार्गदर्शन टिप्पणी दर्ज करें।"
                  : "Track student progress on Part 1 (Self-Discovery) and Part 2 (Aptitude). Submit Part 3 teacher evaluations and recommendations for parent consultations."}
              </p>
            </div>
          </div>

          {/* Filters Bar */}
          <div className="mb-6 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="relative w-full sm:w-72">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-gray-400" />
              <input
                type="text"
                placeholder={isHindi ? "नाम या छात्र आईडी खोजें..." : "Search name or student ID..."}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-4 py-2 rounded-xl border border-gray-200 bg-white text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 shadow-sm"
              />
            </div>

            <div className="flex items-center gap-2 w-full sm:w-auto">
              <span className="text-xs text-gray-500 font-medium shrink-0">
                {isHindi ? "कक्षा फ़िल्टर:" : "Filter by Class:"}
              </span>
              <select
                value={selectedClass}
                onChange={(e) => setSelectedClass(e.target.value)}
                className="px-3 py-2 rounded-xl border border-gray-200 bg-white text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                <option value="all">{isHindi ? "सभी कक्षाएँ (All)" : "All Classes"}</option>
                {uniqueClasses.map((c) => (
                  <option key={c} value={c}>
                    {isHindi ? `कक्षा ${c}` : `Class ${c}`}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Student Roster Cards / Table */}
          <div className="space-y-3 mb-8">
            {filteredStudents.map((s) => {
              const qDone = s.questionnaireStatus === "completed";
              const aDone = s.assessmentStatus === "completed";
              const fDone = s.feedbackStatus === "completed";

              return (
                <div
                  key={s.studentId}
                  className="rounded-2xl border border-gray-200 bg-white p-4 sm:p-5 shadow-sm hover:shadow-md transition-all flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4"
                >
                  {/* Left: Student Basic Info */}
                  <div className="flex items-center gap-3">
                    <Avatar className="h-12 w-12 ring-2 ring-indigo-100">
                      <AvatarFallback className="bg-gradient-to-br from-indigo-500 to-purple-600 text-white font-bold text-base">
                        {s.name.charAt(0).toUpperCase()}
                      </AvatarFallback>
                    </Avatar>
                    <div>
                      <h3 className="font-bold text-gray-900 text-sm sm:text-base">
                        {s.name}
                      </h3>
                      <div className="flex items-center gap-2 text-xs text-gray-500 mt-0.5">
                        <span>ID: <strong className="text-gray-700">{s.studentId}</strong></span>
                        <span>•</span>
                        <span>{isHindi ? `कक्षा: ${s.class}` : `Class: ${s.class}`}</span>
                      </div>
                    </div>
                  </div>

                  {/* Middle: Status Badges */}
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    {/* Questionnaire status */}
                    <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg border bg-gray-50">
                      <BookOpen className="h-3.5 w-3.5 text-blue-600" />
                      <span className="text-[11px] text-gray-600">{isHindi ? "भाग 1" : "Part 1"}:</span>
                      {qDone ? (
                        <span className="text-emerald-700 font-semibold">{isHindi ? "पूर्ण" : "Done"}</span>
                      ) : (
                        <span className="text-gray-400">{isHindi ? "प्रतीक्षारत" : "Pending"}</span>
                      )}
                    </div>

                    {/* Assessment status */}
                    <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg border bg-gray-50">
                      <BrainCircuit className="h-3.5 w-3.5 text-purple-600" />
                      <span className="text-[11px] text-gray-600">{isHindi ? "भाग 2" : "Part 2"}:</span>
                      {aDone ? (
                        <span className="text-purple-700 font-bold">{s.assessmentScore}/15</span>
                      ) : (
                        <span className="text-gray-400">{isHindi ? "प्रतीक्षारत" : "Pending"}</span>
                      )}
                    </div>

                    {/* Feedback status */}
                    <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg border bg-gray-50">
                      <User className="h-3.5 w-3.5 text-emerald-600" />
                      <span className="text-[11px] text-gray-600">{isHindi ? "मूल्यांकन" : "Feedback"}:</span>
                      {fDone ? (
                        <span className="text-emerald-700 font-semibold">{isHindi ? "पूर्ण" : "Evaluated"}</span>
                      ) : (
                        <span className="text-amber-600 font-medium">{isHindi ? "आवश्यक" : "Pending"}</span>
                      )}
                    </div>
                  </div>

                  {/* Right: Action Button */}
                  <div className="w-full sm:w-auto">
                    <Link to={`/teacher/counselling/evaluate/${encodeURIComponent(s.studentId)}`} className="w-full sm:w-auto">
                      <Button
                        size="sm"
                        variant={fDone ? "outline" : "default"}
                        className={`w-full sm:w-auto flex items-center justify-center gap-1.5 text-xs ${
                          !fDone ? "bg-indigo-600 hover:bg-indigo-700 text-white" : "border-indigo-300 text-indigo-700 hover:bg-indigo-50"
                        }`}
                      >
                        {fDone ? (
                          <>
                            <span>{isHindi ? "समीक्षा व संपादन" : "Review / Edit"}</span>
                            <ChevronRight className="h-3.5 w-3.5" />
                          </>
                        ) : (
                          <>
                            <span>{isHindi ? "मूल्यांकन करें" : "Evaluate Student"}</span>
                            <ChevronRight className="h-3.5 w-3.5" />
                          </>
                        )}
                      </Button>
                    </Link>
                  </div>
                </div>
              );
            })}

            {filteredStudents.length === 0 && !loading && (
              <div className="text-center py-12 bg-white rounded-2xl border border-gray-200">
                <User className="h-10 w-10 text-gray-400 mx-auto mb-2" />
                <h4 className="font-bold text-gray-800 text-sm mb-1">
                  {isHindi ? "कोई विद्यार्थी नहीं मिला" : "No students found"}
                </h4>
                <p className="text-xs text-gray-500">
                  {isHindi ? "कृपया कोई अन्य खोज शब्द या फ़िल्टर चुनें।" : "Try another search query or filter."}
                </p>
              </div>
            )}
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
};

export default TeacherCounsellingRoster;
