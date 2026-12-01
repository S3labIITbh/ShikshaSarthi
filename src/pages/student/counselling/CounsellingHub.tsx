import React, { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import axios from "axios";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { getCurrentUser } from "@/lib/session";
import {
  Compass,
  BrainCircuit,
  Sparkles,
  MapPin,
  CheckCircle2,
  Clock,
  ArrowRight,
  BookOpen,
  Award,
  FileText,
  ChevronRight,
  Target,
  Lightbulb,
  GraduationCap,
} from "lucide-react";

const API_URL = import.meta.env.VITE_API_URL || "";

interface StudentCounsellingState {
  status: {
    questionnaire: string;
    assessment: string;
    feedback: string;
  };
  assessmentScore?: number | null;
}

const CounsellingHub: React.FC = () => {
  const navigate = useNavigate();
  const [student, setStudent] = useState<any>(null);
  const [counsellingState, setCounsellingState] = useState<StudentCounsellingState>({
    status: {
      questionnaire: "not_started",
      assessment: "not_started",
      feedback: "not_started",
    },
    assessmentScore: null,
  });
  const [loading, setLoading] = useState(true);
  const [language, setLanguage] = useState(() => localStorage.getItem("appLanguage") || "hi");
  const isHindi = language === "hi";

  useEffect(() => {
    const handleLanguageChange = (event: Event) => {
      const detail = (event as CustomEvent).detail;
      setLanguage(detail?.language || localStorage.getItem("appLanguage") || "hi");
    };

    window.addEventListener("appLanguageChanged", handleLanguageChange);
    return () => window.removeEventListener("appLanguageChanged", handleLanguageChange);
  }, []);

  useEffect(() => {
    const currentUser = getCurrentUser();
    const localData = localStorage.getItem("student");
    const parsedData = localData ? JSON.parse(localData) : {};
    const studentId = currentUser?.studentId || parsedData.student?.studentId || parsedData.studentId;

    if (!studentId) {
      setLoading(false);
      return;
    }

    setStudent(currentUser || parsedData.student || parsedData);

    axios
      .get(`${API_URL}/api/counselling/student/${encodeURIComponent(studentId)}`)
      .then((res) => {
        if (res.data) {
          setCounsellingState({
            status: res.data.status,
            assessmentScore: res.data.assessment ? res.data.assessment.score : null,
          });
        }
      })
      .catch((err) => {
        console.warn("Could not load counselling status, using defaults:", err);
      })
      .finally(() => {
        setLoading(false);
      });
  }, []);

  const qDone = counsellingState.status.questionnaire === "completed";
  const aDone = counsellingState.status.assessment === "completed";
  const fDone = counsellingState.status.feedback === "completed";

  const completedCount = (qDone ? 1 : 0) + (aDone ? 1 : 0) + (fDone ? 1 : 0);
  const progressPercentage = Math.round((completedCount / 3) * 100);

  return (
    <div className="glass-page-bg flex flex-col min-h-screen">
      <Header />

      <main className="flex-1 py-6 md:py-10">
        <div className="edu-container">
          {/* Breadcrumb / Top Bar */}
          <div className="mb-6 flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm text-gray-500">
              <Link to="/student" className="hover:text-edu-blue transition-colors">
                {isHindi ? "डैशबोर्ड" : "Dashboard"}
              </Link>
              <span>/</span>
              <span className="font-semibold text-gray-900">
                {isHindi ? "करियर मार्गदर्शन" : "Career Discovery"}
              </span>
            </div>
            <Link to="/student">
              <Button variant="outline" size="sm">
                {isHindi ? "← वापस जाएं" : "← Back to Dashboard"}
              </Button>
            </Link>
          </div>

          {/* Hero Banner */}
          <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-indigo-700 via-blue-700 to-purple-800 text-white shadow-xl p-6 sm:p-8 mb-8">
            <div className="relative z-10 max-w-3xl">
              <div className="inline-flex items-center gap-2 rounded-full bg-white/20 px-3 py-1 text-xs font-medium backdrop-blur-md mb-4 text-cyan-200">
                <Sparkles className="h-4 w-4 text-cyan-300" />
                {isHindi ? "कक्षा 8–12 भविष्य निर्माण कार्यक्रम" : "Class 8–12 Career & Future Navigator"}
              </div>
              <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight mb-3">
                {isHindi ? "भविष्य की दिशा एवं करियर मार्गदर्शक" : "Career Discovery & Counselling Tutor"}
              </h1>
              <p className="text-blue-100 text-sm sm:text-base leading-relaxed mb-6">
                {isHindi
                  ? "अपनी रुचियों, खूबियों, सोच और करियर की संभावनाओं को समझने की एक सहज और रोचक प्रक्रिया। बिना किसी परीक्षा के डर के अपने भविष्य की सही दिशा चुनें।"
                  : "An anxiety-free platform for self-discovery, cognitive aptitude exploration, and stream pathway planning. Explore your true strengths and align them with higher education and careers."}
              </p>

              {/* Progress Bar inside Hero */}
              <div className="bg-white/10 backdrop-blur-md rounded-xl p-4 border border-white/15 max-w-xl">
                <div className="flex items-center justify-between text-xs sm:text-sm font-medium mb-2">
                  <span>{isHindi ? "मार्गदर्शन प्रगति" : "Counselling Progress"}</span>
                  <span className="text-cyan-300 font-bold">{progressPercentage}% {isHindi ? "पूर्ण" : "Completed"}</span>
                </div>
                <Progress value={progressPercentage} className="h-2.5 bg-white/20" />
                <div className="mt-2 flex items-center justify-between text-[11px] text-blue-200">
                  <span>{isHindi ? "भाग 1: आत्म-खोज" : "Part 1: Self-Discovery"} {qDone ? "✓" : ""}</span>
                  <span>{isHindi ? "भाग 2: बुद्धि परीक्षण" : "Part 2: Aptitude"} {aDone ? "✓" : ""}</span>
                  <span>{isHindi ? "मार्गदर्शन रिपोर्ट" : "Guidance Dossier"} {fDone ? "✓" : ""}</span>
                </div>
              </div>
            </div>

            {/* Decorative background circle */}
            <div className="absolute -right-12 -bottom-12 h-64 w-64 rounded-full bg-cyan-400/20 blur-3xl pointer-events-none" />
            <div className="absolute right-12 top-6 h-36 w-36 rounded-full bg-purple-500/20 blur-2xl pointer-events-none" />
          </div>

          {/* 3 Main Pillars Section */}
          <div className="mb-8">
            <h2 className="text-xl font-bold text-gray-900 mb-2">
              {isHindi ? "करियर मार्गदर्शन के चरण" : "Career Journey Steps"}
            </h2>
            <p className="text-sm text-gray-600 mb-6">
              {isHindi
                ? "क्रमशः इन चरणों को पूरा करें और अपने लिए सर्वश्रेष्ठ करियर रोडमैप प्राप्त करें।"
                : "Complete each sequential stage to unlock your personalized stream and career roadmap."}
            </p>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {/* Card 1: Questionnaire */}
              <Card className="glass-card border-0 ring-1 ring-blue-100/70 hover:shadow-lg transition-all flex flex-col justify-between">
                <CardHeader>
                  <div className="flex items-start justify-between mb-2">
                    <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-50 text-blue-700">
                      <BookOpen className="h-6 w-6" />
                    </div>
                    {qDone ? (
                      <Badge className="bg-emerald-600 text-white flex items-center gap-1">
                        <CheckCircle2 className="h-3 w-3" />
                        {isHindi ? "पूर्ण" : "Completed"}
                      </Badge>
                    ) : (
                      <Badge variant="outline" className="text-blue-700 border-blue-200 bg-blue-50/50">
                        {isHindi ? "चरण 1" : "Stage 1"}
                      </Badge>
                    )}
                  </div>
                  <CardTitle className="text-lg">
                    {isHindi ? "भाग 1: आत्म-खोज प्रश्नावली" : "Part 1: Self-Discovery Questionnaire"}
                  </CardTitle>
                  <CardDescription>
                    {isHindi ? "5 चरणों में अपनी रुचियों, शक्तियों और पसंदीदा काम के माहौल को पहचानें।" : "5 sequential steps to discover your passions, work style, and unique superpowers."}
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <p className="text-xs text-gray-500 leading-relaxed">
                    {isHindi
                      ? "पसंदीदा विषय, खुशी देने वाली गतिविधियाँ, अनूठी क्षमताएँ और वास्तविक जीवन के उदाहरण।"
                      : "Explores favorite subjects, joyful activities, work environment preferences with proof examples."}
                  </p>
                </CardContent>
                <CardFooter className="pt-0">
                  <Link to="/student/counselling/questionnaire" className="w-full">
                    <Button className="w-full bg-blue-600 hover:bg-blue-700 text-white flex items-center justify-center gap-2">
                      {qDone ? (isHindi ? "प्रश्नावली की समीक्षा करें" : "Review Questionnaire") : (isHindi ? "प्रश्नावली शुरू करें" : "Start Questionnaire")}
                      <ArrowRight className="h-4 w-4" />
                    </Button>
                  </Link>
                </CardFooter>
              </Card>

              {/* Card 2: Assessment */}
              <Card className="glass-card border-0 ring-1 ring-purple-100/70 hover:shadow-lg transition-all flex flex-col justify-between">
                <CardHeader>
                  <div className="flex items-start justify-between mb-2">
                    <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-purple-50 text-purple-700">
                      <BrainCircuit className="h-6 w-6" />
                    </div>
                    {aDone ? (
                      <Badge className="bg-emerald-600 text-white flex items-center gap-1">
                        <CheckCircle2 className="h-3 w-3" />
                        {counsellingState.assessmentScore !== null
                          ? `${counsellingState.assessmentScore}/15`
                          : isHindi ? "पूर्ण" : "Completed"}
                      </Badge>
                    ) : (
                      <Badge variant="outline" className="text-purple-700 border-purple-200 bg-purple-50/50">
                        {isHindi ? "चरण 2" : "Stage 2"}
                      </Badge>
                    )}
                  </div>
                  <CardTitle className="text-lg">
                    {isHindi ? "भाग 2: बुद्धि एवं जीवन कौशल परीक्षण" : "Part 2: Brain & Life Assessment"}
                  </CardTitle>
                  <CardDescription>
                    {isHindi ? "15 व्यावहारिक बहुविकल्पीय प्रश्न (सामान्य समझ, तर्कशक्ति और निर्णय क्षमता)।" : "15 practical MCQs evaluating logic, situational awareness, and problem solving."}
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <p className="text-xs text-gray-500 leading-relaxed">
                    {isHindi
                      ? "कोई नकारात्मक अंकन नहीं। हर उत्तर के साथ सीखने और बेहतर बनने के सुझाव।"
                      : "Growth-oriented scoring with instant explanations that encourage curiosity and resilience."}
                  </p>
                </CardContent>
                <CardFooter className="pt-0">
                  <Link to="/student/counselling/assessment" className="w-full">
                    <Button
                      variant={aDone ? "outline" : "default"}
                      className={`w-full flex items-center justify-center gap-2 ${
                        !aDone ? "bg-purple-600 hover:bg-purple-700 text-white" : "border-purple-600 text-purple-700"
                      }`}
                    >
                      {aDone ? (isHindi ? "परिणाम व उत्तर देखें" : "View Assessment Results") : (isHindi ? "परीक्षण शुरू करें" : "Take Assessment")}
                      <ArrowRight className="h-4 w-4" />
                    </Button>
                  </Link>
                </CardFooter>
              </Card>

              {/* Card 3: Career Roadmap Explorer */}
              <Card className="glass-card border-0 ring-1 ring-emerald-100/70 hover:shadow-lg transition-all flex flex-col justify-between">
                <CardHeader>
                  <div className="flex items-start justify-between mb-2">
                    <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
                      <Compass className="h-6 w-6" />
                    </div>
                    <Badge className="bg-gradient-to-r from-emerald-500 to-teal-600 text-white">
                      {isHindi ? "रोडमैप" : "Roadmap"}
                    </Badge>
                  </div>
                  <CardTitle className="text-lg">
                    {isHindi ? "करियर रोडमैप एक्सप्लोरर" : "Career Roadmap Explorer"}
                  </CardTitle>
                  <CardDescription>
                    {isHindi ? "10वीं के बाद सभी स्ट्रीम (साइंस PCM/PCB, कॉमर्स, आर्ट्स व वोकेशनल) के रास्ते।" : "Interactive stream pathways, entrance exams (JEE, NEET, CLAT, CUET) & top professions."}
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <p className="text-xs text-gray-500 leading-relaxed">
                    {isHindi
                      ? "देखें कि कौन-सा विषय आपको किस कॉलेज, डिग्री और भविष्य के करियर तक ले जाएगा।"
                      : "Interactive visual tree showing degrees, competitive entrance exams, and career futures."}
                  </p>
                </CardContent>
                <CardFooter className="pt-0">
                  <Link to="/student/counselling/roadmap" className="w-full">
                    <Button variant="outline" className="w-full border-emerald-600 text-emerald-700 hover:bg-emerald-50 flex items-center justify-center gap-2">
                      {isHindi ? "रोडमैप देखें" : "Explore Roadmap"}
                      <ArrowRight className="h-4 w-4" />
                    </Button>
                  </Link>
                </CardFooter>
              </Card>
            </div>
          </div>

          {/* Quick Guidance Report Banner */}
          <div className="rounded-xl border border-blue-200/60 bg-gradient-to-r from-blue-50/70 via-indigo-50/50 to-white p-5 sm:p-6 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-blue-600 text-white shadow-md">
                <FileText className="h-6 w-6" />
              </div>
              <div>
                <h3 className="font-bold text-gray-900 text-base sm:text-lg">
                  {isHindi ? "मेरी करियर मार्गदर्शन रिपोर्ट" : "My Career Guidance Dossier"}
                </h3>
                <p className="text-xs sm:text-sm text-gray-600">
                  {isHindi
                    ? "आपकी प्रश्नावली, बुद्धि परीक्षण और शिक्षक के अवलोकन का संकलित सारांश।"
                    : "Consolidated growth summary of self-discovery, aptitude score, and counselor feedback."}
                </p>
              </div>
            </div>
            <Link to="/student/counselling/report">
              <Button className="shrink-0 bg-gray-900 text-white hover:bg-black">
                {isHindi ? "रिपोर्ट खोलें" : "View Full Report"}
              </Button>
            </Link>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
};

export default CounsellingHub;
