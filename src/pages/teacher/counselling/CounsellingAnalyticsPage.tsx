import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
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
import {
  ArrowLeft,
  BarChart3,
  Users,
  Award,
  Sparkles,
  Download,
  Printer,
  Compass,
  CheckCircle2,
  TrendingUp,
  Brain,
  Lightbulb,
  Target,
  Layers,
  Heart,
  ChevronRight,
} from "lucide-react";

const API_URL = import.meta.env.VITE_API_URL || "";

interface AnalyticsData {
  cohort: {
    totalStudents: number;
    questionnairesCompleted: number;
    assessmentsCompleted: number;
    feedbacksCompleted: number;
    completionRate: number;
    averageScore: number;
    flawlessScoreCount: number;
    highAptitudePercent: number;
  };
  charts: {
    subjectPassions: Array<{ id: string; label: string; count: number; percent: number; color?: string }>;
    joyfulActivities: Array<{ id: string; label: string; count: number; percent: number; color?: string }>;
    superpowers: Array<{ id: string; label: string; count: number; percent: number; color?: string }>;
    workEnvironment: Array<{ id: string; label: string; count: number; percent: number; color?: string }>;
    careerTrajectories: Array<{ id: string; label: string; count: number; percent: number; color?: string }>;
    scoreDistribution: {
      distribution: Array<{ score: number; count: number; percent: number; tier: string; color?: string }>;
      averageScore: number;
      maxScore: number;
      minScore: number;
    };
    growthNeeds: Array<{ id: string; label: string; count: number; percent: number; color?: string }>;
    teacherRatings: Array<{ id: string; label: string; averageRating: number; responseCount: number }>;
  };
  innovations: Array<{
    studentId: string;
    studentName: string;
    classGrade: string;
    rawProof: string;
    title: string;
    category: string;
    academicDescription: string;
  }>;
  roster: Array<{
    serial: number;
    id: string;
    studentId: string;
    name: string;
    class: string;
    topPassions: string[];
    dreamCareer: string;
    score: number | null;
    totalQuestions: number;
    scorePercent: number | null;
    recommendedStream: string;
    recommendedPathway: string;
    guidanceNote: string;
    feedbackStatus: string;
  }>;
}

const isHindiStored = () => (localStorage.getItem("appLanguage") || "en") === "hi";

const CounsellingAnalyticsPage: React.FC = () => {
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  const [language, setLanguage] = useState(() => localStorage.getItem("appLanguage") || "en");
  const isHindi = language === "hi";

  useEffect(() => {
    const handleLanguageChange = (event: Event) => {
      const detail = (event as CustomEvent).detail;
      setLanguage(detail?.language || localStorage.getItem("appLanguage") || "en");
    };
    window.addEventListener("appLanguageChanged", handleLanguageChange);
    return () => window.removeEventListener("appLanguageChanged", handleLanguageChange);
  }, []);

  useEffect(() => {
    const readJson = (key: string) => {
      try {
        return JSON.parse(localStorage.getItem(key) || "{}");
      } catch {
        return {};
      }
    };
    const currentUser = readJson("currentUser");
    const schoolId =
      currentUser.schoolId ||
      readJson("teacher")?.teacher?.schoolId ||
      readJson("schooladmin")?.user?.schoolId ||
      "";

    // Analytics are always scoped to the signed-in user's school.
    if (!schoolId) {
      setLoadError(isHindiStored() ? "स्कूल सत्र नहीं मिला। कृपया दोबारा लॉगिन करें।" : "No school found for this session. Please log in again.");
      setLoading(false);
      return;
    }

    axios
      .get(`${API_URL}/api/counselling/analytics/${schoolId}`)
      .then((res) => {
        setData(res.data);
      })
      .catch((err) => {
        console.error("Error loading counselling analytics:", err);
        setLoadError(err?.response?.data?.error || "Failed to load counselling analytics.");
      })
      .finally(() => {
        setLoading(false);
      });
  }, []);

  const exportRosterCSV = () => {
    if (!data || !data.roster || data.roster.length === 0) return;

    let csv = `CAREER DISCOVERY & COUNSELLING - COHORT STREAM MATRIX\n`;
    csv += `Generated On: ${new Date().toLocaleDateString()}\n\n`;
    csv += `S.No.,Student ID,Student Name,Class,Aptitude Score,Score %,Dream Career,Recommended Stream,Recommended Pathway,Counselor Guidance Note\n`;

    data.roster.forEach((r, idx) => {
      csv += `${idx + 1},"${r.studentId}","${r.name}","Class ${r.class}",${r.score !== null ? r.score : "N/A"},"${r.scorePercent !== null ? r.scorePercent + "%" : "N/A"}","${r.dreamCareer || "Not answered"}","${r.recommendedStream || "Pending"}","${r.recommendedPathway || ""}","${(r.guidanceNote || "").replace(/"/g, '""')}"\n`;
    });

    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `Counselling_Stream_Matrix_${new Date().toISOString().split("T")[0]}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="glass-page-bg flex flex-col min-h-screen">
      <Header />

      <main className="flex-1 py-6 md:py-10">
        <div className="edu-container max-w-7xl">
          {/* Header Bar */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
            <div className="flex items-center gap-3">
              <Link to="/teacher/counselling">
                <Button variant="ghost" size="sm" className="gap-2">
                  <ArrowLeft className="h-4 w-4" />
                  {isHindi ? "काउंसलिंग रोस्टर पर वापस" : "Back to Roster"}
                </Button>
              </Link>
              <div>
                <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight flex items-center gap-2">
                  <BarChart3 className="h-7 w-7 text-indigo-600" />
                  {isHindi
                    ? "करियर काउंसलिंग समग्र एनालिटिक्स एवं स्ट्रीम मैट्रिक्स"
                    : "Counselling Cohort Analytics & Stream Matrix"}
                </h1>
                <p className="text-sm text-slate-600 mt-0.5">
                  {isHindi
                    ? "समस्त विद्यार्थियों की रुचियों, प्रतिभाओं, नवाचारों और स्ट्रीम चयन का एकीकृत विश्लेषण।"
                    : "Aggregate analytics of student passions, superpowers, practical innovations, and stream recommendations."}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => window.print()}
                className="gap-2 border-slate-300"
              >
                <Printer className="h-4 w-4 text-slate-600" />
                {isHindi ? "प्रिंट रिपोर्ट" : "Print Report"}
              </Button>
              <Button
                size="sm"
                onClick={exportRosterCSV}
                disabled={!data || data.roster.length === 0}
                className="gap-2 bg-indigo-600 hover:bg-indigo-700 text-white font-medium"
              >
                <Download className="h-4 w-4" />
                {isHindi ? "स्ट्रीम मैट्रिक्स CSV डाउनलोड करें" : "Export Stream Matrix CSV"}
              </Button>
            </div>
          </div>

          {loading ? (
            <div className="py-24 text-center">
              <div className="animate-spin inline-block w-8 h-8 border-4 border-current border-t-transparent text-indigo-600 rounded-full mb-3" />
              <p className="text-slate-500 font-medium">
                {isHindi ? "विश्लेषण डेटा लोड हो रहा है..." : "Loading cohort intelligence..."}
              </p>
            </div>
          ) : !data ? (
            <div className="py-20 text-center text-slate-500">
              <p>{loadError || (isHindi ? "डेटा उपलब्ध नहीं है" : "No analytics data available.")}</p>
            </div>
          ) : (
            <div className="space-y-8">
              {/* Cohort Summary KPIs */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <Card className="glass-card border-slate-200">
                  <CardContent className="p-5 flex items-center justify-between">
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                        {isHindi ? "कुल छात्र" : "Total Students"}
                      </p>
                      <h3 className="text-2xl font-bold text-slate-900 mt-1">
                        {data.cohort.totalStudents}
                      </h3>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {data.cohort.completionRate}% {isHindi ? "पूर्णता दर" : "completion rate"}
                      </p>
                    </div>
                    <div className="h-12 w-12 rounded-xl bg-indigo-100 flex items-center justify-center text-indigo-600">
                      <Users className="h-6 w-6" />
                    </div>
                  </CardContent>
                </Card>

                <Card className="glass-card border-slate-200">
                  <CardContent className="p-5 flex items-center justify-between">
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                        {isHindi ? "काउंसलिंग प्रश्नावली पूर्ण" : "Questionnaires Done"}
                      </p>
                      <h3 className="text-2xl font-bold text-emerald-600 mt-1">
                        {data.cohort.questionnairesCompleted} / {data.cohort.totalStudents}
                      </h3>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {isHindi ? "स्व-खोज व वास्तविक प्रमाण" : "Self-discovery & proofs"}
                      </p>
                    </div>
                    <div className="h-12 w-12 rounded-xl bg-emerald-100 flex items-center justify-center text-emerald-600">
                      <CheckCircle2 className="h-6 w-6" />
                    </div>
                  </CardContent>
                </Card>

                <Card className="glass-card border-slate-200">
                  <CardContent className="p-5 flex items-center justify-between">
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                        {isHindi ? "औसत योग्यता स्कोर" : "Average Aptitude"}
                      </p>
                      <h3 className="text-2xl font-bold text-blue-600 mt-1">
                        {data.cohort.averageScore} / 15
                      </h3>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {isHindi ? "संज्ञानात्मक मूल्यांकन" : "Cognitive assessment mean"}
                      </p>
                    </div>
                    <div className="h-12 w-12 rounded-xl bg-blue-100 flex items-center justify-center text-blue-600">
                      <Brain className="h-6 w-6" />
                    </div>
                  </CardContent>
                </Card>

                <Card className="glass-card border-slate-200">
                  <CardContent className="p-5 flex items-center justify-between">
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                        {isHindi ? "उत्कृष्ट प्रदर्शन (15/15)" : "Flawless Aptitude"}
                      </p>
                      <h3 className="text-2xl font-bold text-purple-600 mt-1">
                        {data.cohort.flawlessScoreCount}{" "}
                        <span className="text-sm font-normal text-slate-500">
                          ({data.cohort.highAptitudePercent}%)
                        </span>
                      </h3>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {isHindi ? "100% सही उत्तर" : "Perfect score cohort"}
                      </p>
                    </div>
                    <div className="h-12 w-12 rounded-xl bg-purple-100 flex items-center justify-center text-purple-600">
                      <Award className="h-6 w-6" />
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* Analytical Charts Grid: Figures 1-7 */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Figure 1: Subject Passions */}
                <Card className="glass-card border-slate-200">
                  <CardHeader className="pb-3">
                    <CardTitle className="text-base font-bold flex items-center gap-2">
                      <Sparkles className="h-5 w-5 text-indigo-600" />
                      {isHindi ? "चित्र 1: विषयगत रुचियाँ एवं आकर्षण (प्रश्न 1)" : "Figure 1: Subject Passions & Affinity (Q1)"}
                    </CardTitle>
                    <CardDescription>
                      {isHindi ? "विद्यार्थियों द्वारा चुने गए पसंदीदा अध्ययन क्षेत्र" : "Distribution of academic subjects students love to explore"}
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    {(data.charts.subjectPassions || []).slice(0, 6).map((item) => (
                      <div key={item.id} className="space-y-1">
                        <div className="flex justify-between text-xs font-semibold text-slate-700">
                          <span>{item.label}</span>
                          <span>
                            {item.count} {isHindi ? "छात्र" : "students"} ({item.percent}%)
                          </span>
                        </div>
                        <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                          <div
                            className="h-full rounded-full bg-indigo-600 transition-all duration-500"
                            style={{ width: `${Math.min(item.percent, 100)}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </CardContent>
                </Card>

                {/* Figure 2: Joyful Activities */}
                <Card className="glass-card border-slate-200">
                  <CardHeader className="pb-3">
                    <CardTitle className="text-base font-bold flex items-center gap-2">
                      <Heart className="h-5 w-5 text-emerald-600" />
                      {isHindi ? "चित्र 2: उत्साहवर्धक गतिविधियाँ (प्रश्न 2)" : "Figure 2: Joyful & Engaging Activities (Q2)"}
                    </CardTitle>
                    <CardDescription>
                      {isHindi ? "वे कार्य जिन्हें करते समय समय का भान नहीं रहता" : "Hands-on activities that induce flow state & excitement"}
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    {(data.charts.joyfulActivities || []).slice(0, 6).map((item) => (
                      <div key={item.id} className="space-y-1">
                        <div className="flex justify-between text-xs font-semibold text-slate-700">
                          <span>{item.label}</span>
                          <span>
                            {item.count} ({item.percent}%)
                          </span>
                        </div>
                        <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                          <div
                            className="h-full rounded-full bg-emerald-600 transition-all duration-500"
                            style={{ width: `${Math.min(item.percent, 100)}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </CardContent>
                </Card>

                {/* Figure 3: Superpowers & Strengths */}
                <Card className="glass-card border-slate-200">
                  <CardHeader className="pb-3">
                    <CardTitle className="text-base font-bold flex items-center gap-2">
                      <Award className="h-5 w-5 text-purple-600" />
                      {isHindi ? "चित्र 3: व्यक्तिगत महाशक्तियाँ / कौशल (प्रश्न 3)" : "Figure 3: Personal Superpowers & Strengths (Q3)"}
                    </CardTitle>
                    <CardDescription>
                      {isHindi ? "तार्किक सोच, सहकार्यता, नेतृत्व व व्यावहारिक कौशल" : "Logical thinking, cooperation, leadership & practical dexterity"}
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    {(data.charts.superpowers || []).slice(0, 6).map((item) => (
                      <div key={item.id} className="space-y-1">
                        <div className="flex justify-between text-xs font-semibold text-slate-700">
                          <span>{item.label}</span>
                          <span>
                            {item.count} ({item.percent}%)
                          </span>
                        </div>
                        <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                          <div
                            className="h-full rounded-full bg-purple-600 transition-all duration-500"
                            style={{ width: `${Math.min(item.percent, 100)}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </CardContent>
                </Card>

                {/* Figure 5: Career Trajectories */}
                <Card className="glass-card border-slate-200">
                  <CardHeader className="pb-3">
                    <CardTitle className="text-base font-bold flex items-center gap-2">
                      <Target className="h-5 w-5 text-rose-600" />
                      {isHindi ? "चित्र 4: भावी करियर पथ अन्वेषण (प्रश्न 6)" : "Figure 4: Career Trajectory Exploration (Q6)"}
                    </CardTitle>
                    <CardDescription>
                      {isHindi ? "इंजीनियरिंग, चिकित्सा, सिविल सेवा, कृषि व व्यवसाय" : "Engineering, Healthcare, Civil Services, Agriculture & Business"}
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    {(data.charts.careerTrajectories || []).slice(0, 6).map((item) => (
                      <div key={item.id} className="space-y-1">
                        <div className="flex justify-between text-xs font-semibold text-slate-700">
                          <span>{item.label}</span>
                          <span>
                            {item.count} ({item.percent}%)
                          </span>
                        </div>
                        <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                          <div
                            className="h-full rounded-full bg-rose-600 transition-all duration-500"
                            style={{ width: `${Math.min(item.percent, 100)}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </CardContent>
                </Card>
              </div>

              {/* Student Practical Innovations Showcase */}
              <Card className="glass-card border-slate-200 shadow-sm">
                <CardHeader className="border-b border-slate-200 pb-4">
                  <div className="flex items-center gap-2.5">
                    <div className="h-9 w-9 rounded-lg bg-amber-100 text-amber-700 flex items-center justify-center">
                      <Lightbulb className="h-5 w-5" />
                    </div>
                    <div>
                      <CardTitle className="text-lg font-bold text-slate-900">
                        {isHindi ? "विद्यार्थी व्यावहारिक नवाचार एवं परियोजनाएँ" : "Student Practical Innovations & Prototypes Showcase"}
                      </CardTitle>
                      <CardDescription>
                        {isHindi
                          ? "प्रश्नावली में दर्ज किए गए विद्यार्थियों के व्यावहारिक प्रमाण (टेस्ला कॉइल, बायो-बैटरी, मल्टी-लेयर फार्मिंग, रोबोटिक्स)"
                          : "Empirical prototypes and real-world projects submitted by students in Part 1."}
                      </CardDescription>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="pt-6">
                  {data.innovations.length === 0 ? (
                    <div className="py-8 text-center text-slate-500">
                      <p>{isHindi ? "कोई व्यावहारिक प्रमाण दर्ज नहीं किया गया है।" : "No innovation proofs recorded yet."}</p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                      {data.innovations.map((item, idx) => (
                        <div
                          key={idx}
                          className="p-4 rounded-xl border border-slate-200/80 bg-white/70 hover:shadow-md transition-all space-y-2.5"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <span className="text-xs font-bold text-indigo-700 uppercase tracking-wider px-2 py-0.5 rounded bg-indigo-50 border border-indigo-100">
                              {item.category}
                            </span>
                            <span className="text-xs font-medium text-slate-500">
                              {item.studentName} ({item.studentId})
                            </span>
                          </div>
                          <h4 className="text-sm font-bold text-slate-900">{item.title}</h4>
                          <p className="text-xs text-slate-600 line-clamp-3 italic">
                            "{item.rawProof}"
                          </p>
                          <p className="text-xs text-indigo-900 font-medium bg-indigo-50/50 p-2 rounded-lg border border-indigo-100/60">
                            {item.academicDescription}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Individualized Stream & Career Counseling Matrix (Roster Table) */}
              <Card className="glass-card border-slate-200 shadow-md">
                <CardHeader className="border-b border-slate-200 pb-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <CardTitle className="text-lg font-bold text-slate-900 flex items-center gap-2">
                        <Compass className="h-5 w-5 text-indigo-600" />
                        {isHindi
                          ? "व्यक्तिगत स्ट्रीम एवं करियर काउंसलिंग मैट्रिक्स"
                          : "Individualized Stream & Career Counseling Matrix"}
                      </CardTitle>
                      <CardDescription>
                        {isHindi
                          ? "योग्यता स्कोर, रुचियों और वास्तविक प्रमाणों पर आधारित स्वचालित व शिक्षक-समर्थित स्ट्रीम अनुशंसा।"
                          : "Academic stream deductions synthesized from aptitude marks, passions, and practical achievements."}
                      </CardDescription>
                    </div>
                    <Badge variant="outline" className="text-xs self-start sm:self-auto py-1 px-3">
                      {data.roster.length} {isHindi ? "छात्र सूचीबद्ध" : "students evaluated"}
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent className="p-0">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm border-collapse">
                      <thead>
                        <tr className="bg-slate-50/80 text-slate-600 text-xs font-semibold uppercase tracking-wider border-b border-slate-200">
                          <th className="py-3 px-4">#</th>
                          <th className="py-3 px-4">{isHindi ? "छात्र विवरण" : "Student Details"}</th>
                          <th className="py-3 px-4">{isHindi ? "योग्यता स्कोर" : "Aptitude"}</th>
                          <th className="py-3 px-4">{isHindi ? "सपना / लक्ष्य" : "Dream Career"}</th>
                          <th className="py-3 px-4">{isHindi ? "अनुशंसित स्ट्रीम" : "Recommended Stream"}</th>
                          <th className="py-3 px-4">{isHindi ? "करियर मार्ग" : "Pathway"}</th>
                          <th className="py-3 px-4 text-right">{isHindi ? "डॉक्यूमेंट" : "Action"}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {data.roster.map((r, index) => (
                          <tr key={r.id || index} className="hover:bg-slate-50/60 transition-colors">
                            <td className="py-3.5 px-4 text-slate-400 font-mono text-xs">
                              {index + 1}
                            </td>
                            <td className="py-3.5 px-4">
                              <p className="font-semibold text-slate-900">{r.name}</p>
                              <p className="font-mono text-xs text-slate-500">
                                {r.studentId} | Class {r.class}
                              </p>
                            </td>
                            <td className="py-3.5 px-4">
                              {r.score !== null ? (
                                <Badge className="bg-blue-50 text-blue-700 border-blue-200 font-mono">
                                  {r.score} / 15 ({r.scorePercent}%)
                                </Badge>
                              ) : (
                                <span className="text-xs text-slate-400">Not taken</span>
                              )}
                            </td>
                            <td className="py-3.5 px-4">
                              <span className="text-xs font-medium text-slate-800">
                                {r.dreamCareer || "—"}
                              </span>
                            </td>
                            <td className="py-3.5 px-4">
                              <span className="font-semibold text-indigo-700 text-xs bg-indigo-50 px-2.5 py-1 rounded-md border border-indigo-100 block max-w-xs">
                                {r.recommendedStream || (isHindi ? "लंबित" : "Pending")}
                              </span>
                            </td>
                            <td className="py-3.5 px-4">
                              <span className="text-xs text-slate-600 block max-w-xs">
                                {r.recommendedPathway || "—"}
                              </span>
                            </td>
                            <td className="py-3.5 px-4 text-right">
                              <Link to={`/student/counselling/report`}>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  className="h-8 text-xs text-indigo-600 hover:text-indigo-800 hover:bg-indigo-50"
                                >
                                  {isHindi ? "डोज़ियर देखें" : "View Dossier"}
                                </Button>
                              </Link>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </CardContent>
              </Card>
            </div>
          )}
        </div>
      </main>

      <Footer />
    </div>
  );
};

export default CounsellingAnalyticsPage;
