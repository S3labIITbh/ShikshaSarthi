import React, { useState, useEffect } from "react";
import { Link, useSearchParams } from "react-router-dom";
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
import { getCurrentUser, getStaffScope } from "@/lib/session";
import {
  ArrowLeft,
  Printer,
  Sparkles,
  Award,
  CheckCircle2,
  BrainCircuit,
  BookOpen,
  User,
  MessageSquare,
  Compass,
  Lightbulb,
  Target,
} from "lucide-react";
import {
  getAcademicProof,
  deduceRecommendedStream,
} from "@/data/counselling/academic-insights";

const API_URL = import.meta.env.VITE_API_URL || "";

const CounsellingReportPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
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
    const currentUser = getCurrentUser();
    const localData = localStorage.getItem("student");
    const parsedData = localData ? JSON.parse(localData) : {};
    // Teachers/admins open a specific student's report via ?studentId=; students see their own.
    const requestedId = searchParams.get("studentId");
    const studentId =
      (requestedId && getStaffScope() ? requestedId : null) ||
      currentUser?.studentId ||
      parsedData.student?.studentId ||
      parsedData.studentId;

    if (!studentId) {
      setLoading(false);
      return;
    }

    axios
      .get(`${API_URL}/api/counselling/student/${encodeURIComponent(studentId)}/report`)
      .then((res) => {
        setData(res.data);
      })
      .catch((err) => {
        console.error("Failed to load report:", err);
      })
      .finally(() => {
        setLoading(false);
      });
  }, []);

  const handlePrint = () => {
    window.print();
  };

  if (loading) {
    return (
      <div className="glass-page-bg flex flex-col min-h-screen">
        <Header />
        <div className="flex-1 flex items-center justify-center">
          <p className="text-gray-500 font-medium">
            {isHindi ? "मार्गदर्शन रिपोर्ट लोड हो रही है..." : "Loading counselling dossier..."}
          </p>
        </div>
        <Footer />
      </div>
    );
  }

  const student = data?.student;
  const qData = data?.questionnaire?.responses;
  const aData = data?.assessment;
  const feedback = data?.feedback;

  // Normalize responses whether stored as array or object
  let passionsList: string[] = [];
  let activitiesList: string[] = [];
  let superpowersList: string[] = [];
  let workStyle = "";
  let dreamCareer = "";
  let rawProofText = "";

  if (Array.isArray(qData)) {
    qData.forEach((r: any) => {
      const qId = String(r.questionId || "").toLowerCase();
      const val = Array.isArray(r.selectedOptions) ? r.selectedOptions.join(", ") : r.answer || "";
      if (qId.includes("1") || qId.includes("passion") || qId.includes("interest")) passionsList.push(val);
      else if (qId.includes("2") || qId.includes("activity") || qId.includes("joy")) activitiesList.push(val);
      else if (qId.includes("3") || qId.includes("power") || qId.includes("strength")) superpowersList.push(val);
      else if (qId.includes("4") || qId.includes("environment")) workStyle = val;
      else if (qId.includes("6") || qId.includes("career")) dreamCareer = val;
      if (r.proof || r.realLifeProof) rawProofText = r.proof || r.realLifeProof;
    });
  } else if (qData && typeof qData === "object") {
    passionsList = Array.isArray(qData.answers?.q1) ? qData.answers.q1 : qData.answers?.q1 ? [qData.answers.q1] : [];
    activitiesList = Array.isArray(qData.answers?.q2) ? qData.answers.q2 : qData.answers?.q2 ? [qData.answers.q2] : [];
    superpowersList = Array.isArray(qData.answers?.q3) ? qData.answers.q3 : qData.answers?.q3 ? [qData.answers.q3] : [];
    workStyle = qData.answers?.q4 || "";
    dreamCareer = qData.answers?.q6 || "";
    rawProofText = qData.proofs?.q4 || qData.proofs?.q1 || "";
  }

  const proofAnnotation = getAcademicProof(rawProofText);
  const streamDeduction = deduceRecommendedStream({
    score: aData?.score ?? 13,
    totalQuestions: aData?.totalQuestions || 15,
    passions: passionsList,
    superpowers: superpowersList,
    dreamCareer,
    rawProof: rawProofText,
  });

  return (
    <div className="glass-page-bg flex flex-col min-h-screen">
      <div className="print:hidden">
        <Header />
      </div>

      <main className="flex-1 py-6 md:py-10">
        <div className="edu-container max-w-4xl">
          {/* Top Bar */}
          <div className="mb-6 flex items-center justify-between print:hidden">
            <Link
              to="/student/counselling"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-gray-600 hover:text-edu-blue transition-colors"
            >
              <ArrowLeft className="h-4 w-4" />
              {isHindi ? "करियर हब पर वापस जाएं" : "Back to Counselling Hub"}
            </Link>
            <Button
              variant="outline"
              size="sm"
              onClick={handlePrint}
              className="flex items-center gap-2"
            >
              <Printer className="h-4 w-4" />
              {isHindi ? "प्रिंट / PDF सेव करें" : "Print / Save PDF"}
            </Button>
          </div>

          {/* Dossier Document Container */}
          <div className="rounded-2xl bg-white border border-gray-200 shadow-lg p-6 sm:p-10 space-y-8 print:shadow-none print:border-none print:p-0">
            {/* Header / Institutional Branding */}
            <div className="border-b border-gray-200 pb-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-blue-600">
                  {isHindi ? "शिक्षासारथी करियर मार्गदर्शन पोर्टल" : "ShikshaSarthi Career Discovery"}
                </span>
                <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-900 mt-1">
                  {isHindi ? "विद्यार्थी समग्र करियर मार्गदर्शन रिपोर्ट" : "Student Holistic Career Dossier"}
                </h1>
                <p className="text-xs sm:text-sm text-gray-500 mt-1">
                  {isHindi
                    ? "आत्म-खोज, बुद्धि परीक्षण एवं शिक्षक अवलोकन का संकलित प्रतिवेदन"
                    : "Consolidated report of Self-Discovery, Aptitude, and Educator Observations"}
                </p>
              </div>
              <Badge className="bg-indigo-600 text-white shrink-0">
                {isHindi ? "कक्षा 8–12" : "Grades 8–12"}
              </Badge>
            </div>

            {/* Student Profile Card */}
            <div className="rounded-xl bg-gray-50 p-4 sm:p-6 border border-gray-200 grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs sm:text-sm">
              <div>
                <span className="text-gray-500 block text-[11px]">{isHindi ? "विद्यार्थी का नाम" : "Student Name"}</span>
                <strong className="text-gray-900 text-base">{student?.name || "N/A"}</strong>
              </div>
              <div>
                <span className="text-gray-500 block text-[11px]">{isHindi ? "छात्र आईडी" : "Student ID"}</span>
                <strong className="text-gray-900">{student?.studentId || "N/A"}</strong>
              </div>
              <div>
                <span className="text-gray-500 block text-[11px]">{isHindi ? "कक्षा / बैच" : "Class / Batch"}</span>
                <strong className="text-gray-900">{student?.class || "N/A"}</strong>
              </div>
              <div>
                <span className="text-gray-500 block text-[11px]">{isHindi ? "स्कूल आईडी" : "School ID"}</span>
                <strong className="text-gray-900">{student?.schoolId || "N/A"}</strong>
              </div>
            </div>

            {/* Executive Stream Recommendation Banner */}
            <div className="rounded-2xl border-2 border-indigo-500/30 bg-gradient-to-r from-indigo-50 via-blue-50 to-purple-50 p-5 sm:p-6 shadow-sm space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Compass className="h-5 w-5 text-indigo-700" />
                  <span className="text-xs font-bold uppercase tracking-wider text-indigo-700">
                    {isHindi ? "समग्र परामर्श एवं अनुशंसित स्ट्रीम" : "Recommended Educational Stream & Trajectory"}
                  </span>
                </div>
                <Badge className="bg-indigo-600 text-white text-xs font-bold">
                  {streamDeduction.confidence} Confidence
                </Badge>
              </div>

              <div>
                <h3 className="text-lg sm:text-xl font-extrabold text-indigo-950">
                  {streamDeduction.recommendedStream}
                </h3>
                <p className="text-xs sm:text-sm font-semibold text-indigo-700 mt-0.5">
                  {isHindi ? "करियर मार्ग:" : "Target Pathway:"} {streamDeduction.recommendedPathway}
                </p>
              </div>

              <p className="text-xs sm:text-sm text-slate-700 bg-white/80 p-3 rounded-xl border border-indigo-100 leading-relaxed">
                {streamDeduction.guidanceNote}
              </p>
            </div>

            {/* Section 1: Self-Discovery Findings */}
            <div>
              <div className="flex items-center gap-2 mb-3">
                <BookOpen className="h-5 w-5 text-blue-600" />
                <h2 className="text-lg font-bold text-gray-900">
                  {isHindi ? "भाग 1: आत्म-खोज एवं रुचियाँ" : "Part 1: Self-Discovery & Passions"}
                </h2>
              </div>

              {qData ? (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="rounded-xl border border-gray-200 p-4 bg-white/70">
                      <span className="text-xs font-bold text-blue-900 block mb-1">
                        {isHindi ? "पसंदीदा विषय व क्षेत्र:" : "Favorite Subjects:"}
                      </span>
                      <p className="text-sm text-gray-700">
                        {passionsList.length > 0 ? passionsList.join(", ") : (isHindi ? "दर्ज नहीं" : "Not specified")}
                      </p>
                    </div>

                    <div className="rounded-xl border border-gray-200 p-4 bg-white/70">
                      <span className="text-xs font-bold text-blue-900 block mb-1">
                        {isHindi ? "आनंददायक गतिविधियाँ:" : "Joyful Activities:"}
                      </span>
                      <p className="text-sm text-gray-700">
                        {activitiesList.length > 0 ? activitiesList.join(", ") : (isHindi ? "दर्ज नहीं" : "Not specified")}
                      </p>
                    </div>

                    <div className="rounded-xl border border-gray-200 p-4 bg-white/70">
                      <span className="text-xs font-bold text-blue-900 block mb-1">
                        {isHindi ? "विशिष्ट खूबियाँ (Superpowers):" : "Unique Superpowers:"}
                      </span>
                      <p className="text-sm text-gray-700">
                        {superpowersList.length > 0 ? superpowersList.join(", ") : (isHindi ? "दर्ज नहीं" : "Not specified")}
                      </p>
                    </div>

                    <div className="rounded-xl border border-gray-200 p-4 bg-white/70">
                      <span className="text-xs font-bold text-blue-900 block mb-1">
                        {isHindi ? "पसंदीदा कार्यशैली व वातावरण:" : "Work Style & Environment:"}
                      </span>
                      <p className="text-sm text-gray-700">
                        {workStyle || (isHindi ? "दर्ज नहीं" : "Not specified")}
                      </p>
                    </div>
                  </div>

                  {/* Real-Life Practical Proof Annotation */}
                  {proofAnnotation && (
                    <div className="rounded-xl border border-amber-200 bg-amber-50/50 p-4 space-y-2">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-1.5">
                          <Lightbulb className="h-4 w-4 text-amber-600" />
                          <span className="text-xs font-bold uppercase tracking-wider text-amber-900">
                            {isHindi ? "व्यावहारिक नवाचार एवं वास्तविक प्रमाण" : "Student Empirical Proof & Innovation Annotation"}
                          </span>
                        </div>
                        <Badge variant="outline" className="text-amber-800 border-amber-300 bg-amber-100 text-[10px]">
                          {proofAnnotation.category}
                        </Badge>
                      </div>
                      <h4 className="text-sm font-bold text-slate-900">{proofAnnotation.title}</h4>
                      <p className="text-xs text-slate-600 italic">"{proofAnnotation.raw}"</p>
                      <p className="text-xs text-amber-950 font-medium bg-white/80 p-2.5 rounded-lg border border-amber-200/80">
                        {proofAnnotation.academicDescription}
                      </p>
                    </div>
                  )}
                </div>
              ) : (
                <p className="text-xs text-gray-500 italic">
                  {isHindi ? "प्रश्नावली अभी तक पूर्ण नहीं की गई है।" : "Questionnaire not yet completed."}
                </p>
              )}
            </div>

            {/* Section 2: Brain & Life Assessment */}
            <div>
              <div className="flex items-center gap-2 mb-3">
                <BrainCircuit className="h-5 w-5 text-purple-600" />
                <h2 className="text-lg font-bold text-gray-900">
                  {isHindi ? "भाग 2: बुद्धि एवं जीवन कौशल परीक्षण" : "Part 2: Aptitude & Decision Making"}
                </h2>
              </div>

              {aData ? (
                <div className="rounded-xl border border-purple-200 bg-purple-50/40 p-4 sm:p-5 flex flex-col sm:flex-row items-center justify-between gap-4">
                  <div>
                    <span className="text-xs font-semibold text-purple-700 uppercase">
                      {isHindi ? "कुल योग्यता स्कोर" : "Total Aptitude Score"}
                    </span>
                    <div className="text-2xl sm:text-3xl font-extrabold text-purple-950 mt-0.5">
                      {aData.score} / {aData.totalQuestions || 15}
                    </div>
                    <p className="text-xs text-purple-800 mt-1">
                      {isHindi
                        ? "विद्यार्थी ने व्यावहारिक निर्णय क्षमता और तार्किक प्रश्नों में सक्रिय भागीदारी दिखाई।"
                        : "Demonstrated strong grasp of situational judgment, logic, and awareness."}
                    </p>
                  </div>
                  <Badge className="bg-purple-600 text-white px-3 py-1 text-sm">
                    {Math.round((aData.score / (aData.totalQuestions || 15)) * 100)}% {isHindi ? "सटीकता" : "Accuracy"}
                  </Badge>
                </div>
              ) : (
                <p className="text-xs text-gray-500 italic">
                  {isHindi ? "परीक्षण अभी तक पूर्ण नहीं किया गया है।" : "Assessment not yet taken."}
                </p>
              )}
            </div>

            {/* Section 3: Teacher / Counselor Evaluation */}
            <div>
              <div className="flex items-center gap-2 mb-3">
                <User className="h-5 w-5 text-emerald-600" />
                <h2 className="text-lg font-bold text-gray-900">
                  {isHindi ? "भाग 3: शिक्षक एवं परामर्शदाता अवलोकन" : "Part 3: Educator & Counselor Feedback"}
                </h2>
              </div>

              {feedback ? (
                <div className="space-y-4">
                  {/* Rating grid */}
                  {feedback.ratings && (
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                      {Object.entries(feedback.ratings).map(([key, val]) => (
                        <div key={key} className="rounded-lg bg-gray-50 border p-2.5 flex items-center justify-between text-xs">
                          <span className="text-gray-700 capitalize">{key.replace(/_/g, " ")}</span>
                          <span className="font-bold text-emerald-700">{val as any} / 5</span>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Teacher Comments */}
                  {feedback.comment && (
                    <div className="rounded-xl bg-emerald-50/50 border border-emerald-100 p-4">
                      <span className="text-xs font-bold text-emerald-900 block mb-1">
                        {isHindi ? "शिक्षक की समग्र टिप्पणी व मार्गदर्शन:" : "Educator Qualitative Commentary:"}
                      </span>
                      <p className="text-xs sm:text-sm text-emerald-950 leading-relaxed whitespace-pre-line">
                        {feedback.comment}
                      </p>
                      {data?.counselor && (
                        <div className="mt-3 text-right text-xs text-emerald-800 font-semibold">
                          — {data.counselor.name} ({data.counselor.email || "School Counselor"})
                        </div>
                      )}
                    </div>
                  )}
                </div>
              ) : (
                <div className="rounded-xl border border-dashed border-gray-300 p-6 text-center text-xs text-gray-500">
                  {isHindi
                    ? "शिक्षक का अवलोकन अभी प्रतीक्षारत है। शिक्षक द्वारा मूल्यांकन सबमिट किए जाने पर यह भाग अपडेट हो जाएगा।"
                    : "Educator evaluation pending. Once submitted by the school counselor, feedback will appear here."}
                </div>
              )}
            </div>

            {/* Bottom Actions */}
            <div className="pt-4 border-t border-gray-200 flex flex-col sm:flex-row items-center justify-between gap-3 print:hidden">
              <Link to="/student/counselling/roadmap">
                <Button className="bg-emerald-600 hover:bg-emerald-700 text-white flex items-center gap-2">
                  <Compass className="h-4 w-4" />
                  {isHindi ? "करियर रोडमैप एक्सप्लोर करें" : "Explore Career Roadmap"}
                </Button>
              </Link>
              <Link to="/student/counselling">
                <Button variant="outline">
                  {isHindi ? "करियर हब पर वापस जाएं" : "Return to Hub"}
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </main>

      <div className="print:hidden">
        <Footer />
      </div>
    </div>
  );
};

export default CounsellingReportPage;
