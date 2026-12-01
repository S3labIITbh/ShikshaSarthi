import React, { useState, useEffect } from "react";
import { Link, useParams, useNavigate } from "react-router-dom";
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
import Cookies from "js-cookie";
import {
  teacherFeedbackQuestions,
  TeacherFeedbackQuestion,
} from "@/data/counselling/teacher-feedback";
import {
  ArrowLeft,
  CheckCircle2,
  User,
  Star,
  BookOpen,
  BrainCircuit,
  MessageSquare,
  Sparkles,
  HelpCircle,
} from "lucide-react";

const API_URL = import.meta.env.VITE_API_URL || "";

const TeacherEvaluationPage: React.FC = () => {
  const { studentId } = useParams<{ studentId: string }>();
  const navigate = useNavigate();

  const [studentData, setStudentData] = useState<any>(null);
  const [teacherId, setTeacherId] = useState<string>("");
  const [ratings, setRatings] = useState<Record<string, number>>({});
  const [strongestAreas, setStrongestAreas] = useState<string[]>([]);
  const [interestedAreas, setInterestedAreas] = useState<string[]>([]);
  const [workingStyle, setWorkingStyle] = useState<string>("");
  const [comment, setComment] = useState<string>("");

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [savedSuccess, setSavedSuccess] = useState(false);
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

    if (studentId) {
      axios
        .get(`${API_URL}/api/counselling/student/${encodeURIComponent(studentId)}`)
        .then((res) => {
          setStudentData(res.data);
          if (res.data?.feedback) {
            const f = res.data.feedback;
            if (Array.isArray(f.ratings)) {
              // Older records store ratings as [{ questionId, rating }]
              setRatings(Object.fromEntries(f.ratings.map((r: any) => [r.questionId || r.competencyId, r.rating])));
            } else if (f.ratings) {
              setRatings(f.ratings);
            }
            if (Array.isArray(f.strongestAreas)) setStrongestAreas(f.strongestAreas);
            if (Array.isArray(f.interestedAreas)) setInterestedAreas(f.interestedAreas);
            if (f.workingStyle) setWorkingStyle(f.workingStyle);
            if (f.comment) setComment(f.comment);
          }
        })
        .catch((err) => {
          console.error("Failed to load student data:", err);
        })
        .finally(() => {
          setLoading(false);
        });
    }
  }, [studentId]);

  const handleRatingChange = (qId: string, rating: number) => {
    setRatings((prev) => ({
      ...prev,
      [qId]: rating,
    }));
  };

  const handleMultiSelect = (
    field: "strongest" | "interested",
    val: string,
    max: number = 3
  ) => {
    if (field === "strongest") {
      if (strongestAreas.includes(val)) {
        setStrongestAreas(strongestAreas.filter((item) => item !== val));
      } else if (strongestAreas.length < max) {
        setStrongestAreas([...strongestAreas, val]);
      }
    } else {
      if (interestedAreas.includes(val)) {
        setInterestedAreas(interestedAreas.filter((item) => item !== val));
      } else if (interestedAreas.length < max) {
        setInterestedAreas([...interestedAreas, val]);
      }
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!teacherId || !studentId) {
      alert("Missing teacher or student ID session.");
      return;
    }

    setSubmitting(true);
    try {
      await axios.post(
        `${API_URL}/api/counselling/teacher/${encodeURIComponent(teacherId)}/evaluate/${encodeURIComponent(studentId)}`,
        {
          ratings,
          strongestAreas,
          interestedAreas,
          workingStyle,
          comment,
        }
      );

      setSavedSuccess(true);
      window.scrollTo({ top: 0, behavior: "smooth" });
      setTimeout(() => {
        navigate("/teacher/counselling");
      }, 1500);
    } catch (err: any) {
      console.error("Failed to save evaluation:", err);
      const serverMsg = err?.response?.data?.error;
      alert(isHindi ? "मूल्यांकन सबमिट करने में विफल।" : serverMsg || "Failed to save evaluation.");
    } finally {
      setSubmitting(false);
    }
  };

  const ratingQuestions = teacherFeedbackQuestions.filter((q) => q.type === "rating");
  const strongestQuestion = teacherFeedbackQuestions.find((q) => q.id === "tf8");
  const interestQuestion = teacherFeedbackQuestions.find((q) => q.id === "tf9");
  const styleQuestion = teacherFeedbackQuestions.find((q) => q.id === "tf10");

  const student = studentData?.student;

  return (
    <div className="glass-page-bg flex flex-col min-h-screen">
      <Header />

      <main className="flex-1 py-6 md:py-10">
        <div className="edu-container max-w-4xl">
          {/* Top Bar */}
          <div className="mb-6 flex items-center justify-between">
            <Link
              to="/teacher/counselling"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-gray-600 hover:text-edu-blue transition-colors"
            >
              <ArrowLeft className="h-4 w-4" />
              {isHindi ? "रोस्टर पर वापस जाएं" : "Back to Counselling Roster"}
            </Link>
          </div>

          {savedSuccess && (
            <div className="mb-6 rounded-xl bg-emerald-50 border border-emerald-200 p-4 text-emerald-800 flex items-center gap-2">
              <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0" />
              <span className="font-semibold text-sm">
                {isHindi
                  ? "शिक्षक अवलोकन एवं मार्गदर्शन सफलतापूर्वक सुरक्षित कर लिया गया! रोस्टर पर ले जाया जा रहा है..."
                  : "Evaluation saved successfully! Returning to roster..."}
              </span>
            </div>
          )}

          {/* Student Profile Overview Card */}
          <div className="rounded-2xl bg-white border border-gray-200 shadow-md p-6 mb-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="h-14 w-14 rounded-full bg-indigo-100 text-indigo-700 flex items-center justify-center font-bold text-xl">
                {student?.name?.charAt(0).toUpperCase() || "S"}
              </div>
              <div>
                <span className="text-xs font-semibold text-indigo-600 uppercase">
                  {isHindi ? "विद्यार्थी मूल्यांकन" : "Student Evaluation"}
                </span>
                <h1 className="text-xl sm:text-2xl font-bold text-gray-900">
                  {student?.name || "Student"}
                </h1>
                <div className="flex items-center gap-2 text-xs text-gray-500 mt-1">
                  <span>ID: <strong className="text-gray-700">{student?.studentId}</strong></span>
                  <span>•</span>
                  <span>Class: <strong className="text-gray-700">{student?.class}</strong></span>
                </div>
              </div>
            </div>

            {/* Status pills */}
            <div className="flex items-center gap-2">
              <Badge variant="outline" className="text-xs">
                {isHindi ? "भाग 1: " : "Part 1: "}
                {studentData?.status?.questionnaire === "completed" ? "✓ Done" : "Pending"}
              </Badge>
              <Badge variant="outline" className="text-xs">
                {isHindi ? "भाग 2: " : "Part 2: "}
                {studentData?.status?.assessment === "completed"
                  ? `${studentData.assessment.score}/15`
                  : "Pending"}
              </Badge>
            </div>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-8 mb-12">
            {/* Section 1: 12 Rating Competencies */}
            <Card className="glass-card border-0 ring-1 ring-gray-200/80 shadow-md">
              <CardHeader>
                <CardTitle className="text-lg font-bold text-gray-900">
                  {isHindi ? "1. विद्यार्थी दक्षता एवं व्यवहार अवलोकन (1–5 स्केल)" : "1. Behavioral Competencies (1–5 Scale)"}
                </CardTitle>
                <CardDescription className="text-xs">
                  {isHindi
                    ? "1 = अत्यंत प्रारंभिक / निम्न स्तर, 3 = संतोषजनक / औसत, 5 = असाधारण / श्रेष्ठ"
                    : "1 = Minimal/Developing, 3 = Average/Consistent, 5 = Outstanding/Exemplary"}
                </CardDescription>
              </CardHeader>

              <CardContent className="space-y-6">
                {ratingQuestions.map((q, idx) => {
                  const currentScore = ratings[q.id] || 0;
                  return (
                    <div key={q.id} className="pb-5 border-b border-gray-100 last:border-b-0 space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <label className="text-xs sm:text-sm font-semibold text-gray-900 leading-snug">
                          {idx + 1}. {isHindi ? q.questionHi || q.question : q.question}
                        </label>
                        {currentScore > 0 && (
                          <Badge className="bg-indigo-600 text-white text-[11px] shrink-0">
                            {currentScore} / 5
                          </Badge>
                        )}
                      </div>

                      {/* Guidance text if available */}
                      {(isHindi ? q.guidanceHi : q.guidance) && (
                        <p className="text-[11px] text-gray-500 italic">
                          {(isHindi ? q.guidanceHi : q.guidance)?.join(" • ")}
                        </p>
                      )}

                      {/* 1-5 Radio Buttons */}
                      <div className="flex items-center gap-2 pt-1">
                        {[1, 2, 3, 4, 5].map((val) => {
                          const isSel = currentScore === val;
                          return (
                            <button
                              key={val}
                              type="button"
                              onClick={() => handleRatingChange(q.id, val)}
                              className={`flex-1 py-2 rounded-xl text-xs sm:text-sm font-bold border transition-all ${
                                isSel
                                  ? "bg-indigo-600 text-white border-indigo-600 shadow-md ring-2 ring-indigo-400/20"
                                  : "bg-white text-gray-700 border-gray-200 hover:bg-gray-50"
                              }`}
                            >
                              {val}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </CardContent>
            </Card>

            {/* Section 2: Strongest Areas */}
            {strongestQuestion && strongestQuestion.options && (
              <Card className="glass-card border-0 ring-1 ring-gray-200/80 shadow-md">
                <CardHeader>
                  <CardTitle className="text-base sm:text-lg font-bold text-gray-900">
                    {isHindi ? "2. विद्यार्थी की सबसे मजबूत क्षमताएँ (अधिकतम 3)" : "2. Student's Strongest Competencies (Max 3)"}
                  </CardTitle>
                  <CardDescription className="text-xs">
                    {isHindi ? strongestQuestion.questionHi : strongestQuestion.question}
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                    {strongestQuestion.options.map((opt) => {
                      const isSel = strongestAreas.includes(opt.value);
                      return (
                        <button
                          key={opt.value}
                          type="button"
                          onClick={() => handleMultiSelect("strongest", opt.value, 3)}
                          className={`p-3 rounded-xl border text-xs sm:text-sm font-medium text-left transition-all ${
                            isSel
                              ? "bg-blue-50 border-blue-600 text-blue-900 font-semibold ring-2 ring-blue-500/20 shadow-sm"
                              : "bg-white border-gray-200 text-gray-700 hover:bg-gray-50"
                          }`}
                        >
                          {isHindi ? opt.labelHi || opt.label : opt.label}
                        </button>
                      );
                    })}
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Section 3: Recommended Career Directions */}
            {interestQuestion && interestQuestion.options && (
              <Card className="glass-card border-0 ring-1 ring-gray-200/80 shadow-md">
                <CardHeader>
                  <CardTitle className="text-base sm:text-lg font-bold text-gray-900">
                    {isHindi ? "3. अनुशंसित करियर दिशाएँ (अधिकतम 3)" : "3. Recommended Career Directions (Max 3)"}
                  </CardTitle>
                  <CardDescription className="text-xs">
                    {isHindi ? interestQuestion.questionHi : interestQuestion.question}
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                    {interestQuestion.options.map((opt) => {
                      const isSel = interestedAreas.includes(opt.value);
                      return (
                        <button
                          key={opt.value}
                          type="button"
                          onClick={() => handleMultiSelect("interested", opt.value, 3)}
                          className={`p-3 rounded-xl border text-xs sm:text-sm font-medium text-left transition-all ${
                            isSel
                              ? "bg-purple-50 border-purple-600 text-purple-900 font-semibold ring-2 ring-purple-500/20 shadow-sm"
                              : "bg-white border-gray-200 text-gray-700 hover:bg-gray-50"
                          }`}
                        >
                          {isHindi ? opt.labelHi || opt.label : opt.label}
                        </button>
                      );
                    })}
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Section 4: Working Style */}
            {styleQuestion && styleQuestion.options && (
              <Card className="glass-card border-0 ring-1 ring-gray-200/80 shadow-md">
                <CardHeader>
                  <CardTitle className="text-base sm:text-lg font-bold text-gray-900">
                    {isHindi ? "4. उपयुक्त कार्यशैली वातावरण" : "4. Ideal Work Environment Style"}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    {styleQuestion.options.map((opt) => {
                      const isSel = workingStyle === opt.value;
                      return (
                        <button
                          key={opt.value}
                          type="button"
                          onClick={() => setWorkingStyle(opt.value)}
                          className={`w-full p-3 rounded-xl border text-xs sm:text-sm text-left transition-all flex items-center justify-between ${
                            isSel
                              ? "bg-emerald-50 border-emerald-600 text-emerald-900 font-semibold ring-2 ring-emerald-500/20"
                              : "bg-white border-gray-200 text-gray-700 hover:bg-gray-50"
                          }`}
                        >
                          <span>{isHindi ? opt.labelHi || opt.label : opt.label}</span>
                          {isSel && <div className="h-2.5 w-2.5 rounded-full bg-emerald-600" />}
                        </button>
                      );
                    })}
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Section 5: Qualitative Commentary */}
            <Card className="glass-card border-0 ring-1 ring-gray-200/80 shadow-md">
              <CardHeader>
                <CardTitle className="text-base sm:text-lg font-bold text-gray-900">
                  {isHindi ? "5. शिक्षक / परामर्शदाता की विस्तृत टिप्पणी [वैकल्पिक]" : "5. Educator Qualitative Feedback [Optional]"}
                </CardTitle>
                <CardDescription className="text-xs">
                  {isHindi
                    ? "अभिभावकों एवं विद्यार्थी के मार्गदर्शन हेतु विद्यार्थी की विशिष्ट खूबियों, सुधार के क्षेत्रों और करियर प्रेरणा पर टिप्पणी लिखें।"
                    : "Share detailed observations on student strengths, character, and guidance for parents and counselors."}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <textarea
                  rows={5}
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder={
                    isHindi
                      ? "यहाँ विद्यार्थी के संबंध में अपना विस्तृत अवलोकन लिखें (उदा. गणितीय अभिरुचि, वैज्ञानिक जिज्ञासा, कक्षा में भागीदारी)..."
                      : "Write holistic commentary regarding student potential, unique curiosity, and recommended focus areas..."
                  }
                  className="w-full text-xs sm:text-sm rounded-xl border border-gray-200 p-3 focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white"
                />
              </CardContent>
            </Card>

            {/* Submit Bar */}
            <div className="flex items-center justify-end gap-3 pt-4">
              <Link to="/teacher/counselling">
                <Button variant="outline" type="button">
                  {isHindi ? "रद्द करें" : "Cancel"}
                </Button>
              </Link>
              <Button
                type="submit"
                disabled={submitting}
                className="bg-indigo-600 hover:bg-indigo-700 text-white px-8 flex items-center gap-2"
              >
                {submitting ? (
                  <span>{isHindi ? "सुरक्षित हो रहा है..." : "Saving..."}</span>
                ) : (
                  <>
                    <span>{isHindi ? "मूल्यांकन सुरक्षित करें" : "Save Evaluation"}</span>
                    <CheckCircle2 className="h-4 w-4" />
                  </>
                )}
              </Button>
            </div>
          </form>
        </div>
      </main>

      <Footer />
    </div>
  );
};

export default TeacherEvaluationPage;
