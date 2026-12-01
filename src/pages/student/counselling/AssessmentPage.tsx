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
  assessmentQuestions,
  AssessmentQuestion,
} from "@/data/counselling/assessment";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  BrainCircuit,
  Sparkles,
  Award,
  RefreshCw,
  HelpCircle,
  Lightbulb,
  Compass,
} from "lucide-react";

const API_URL = import.meta.env.VITE_API_URL || "";

const AssessmentPage: React.FC = () => {
  const navigate = useNavigate();
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedAnswers, setSelectedAnswers] = useState<Record<string, string>>({});
  const [studentId, setStudentId] = useState<string>("");
  const [submitting, setSubmitting] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [finalScore, setFinalScore] = useState<number>(0);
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
    const id = currentUser?.studentId || parsedData.student?.studentId || parsedData.studentId;

    if (id) {
      setStudentId(id);
      axios
        .get(`${API_URL}/api/counselling/student/${encodeURIComponent(id)}`)
        .then((res) => {
          if (res.data?.assessment) {
            const raw = res.data.assessment;
            if (raw.status === "completed" && Array.isArray(raw.responses)) {
              const map: Record<string, string> = {};
              raw.responses.forEach((r: any) => {
                map[r.questionId] = r.selectedAnswer;
              });
              setSelectedAnswers(map);
              setFinalScore(raw.score);
              setIsSubmitted(true);
            }
          }
        })
        .catch((err) => {
          console.warn("Could not prefill assessment:", err);
        });
    }
  }, []);

  const currentQ = assessmentQuestions[currentIndex];

  const handleSelectOption = (answer: string) => {
    if (isSubmitted) return; // Read-only in review mode
    setSelectedAnswers({
      ...selectedAnswers,
      [currentQ.id]: answer,
    });
  };

  const handleNext = () => {
    if (currentIndex < assessmentQuestions.length - 1) {
      setCurrentIndex(currentIndex + 1);
    }
  };

  const handlePrev = () => {
    if (currentIndex > 0) {
      setCurrentIndex(currentIndex - 1);
    }
  };

  const calculateScoreAndSubmit = async () => {
    if (!studentId) {
      alert(isHindi ? "विद्यार्थी सत्र नहीं मिला।" : "Student session not found.");
      return;
    }

    setSubmitting(true);

    let score = 0;
    const formattedResponses = assessmentQuestions.map((q, idx) => {
      const selected = selectedAnswers[q.id];
      // Compare with both English and Hindi correctAnswer
      const isCorrect =
        selected === q.correctAnswer ||
        selected === q.correctAnswerHi ||
        (q.optionsHi && q.options && q.optionsHi[q.options.indexOf(q.correctAnswer)] === selected);

      if (isCorrect) {
        score += 1;
      }

      return {
        questionId: q.id,
        selectedAnswer: selected || "",
        isCorrect: Boolean(isCorrect),
      };
    });

    try {
      await axios.post(`${API_URL}/api/counselling/student/${encodeURIComponent(studentId)}/assessment`, {
        responses: formattedResponses,
        score,
        totalQuestions: assessmentQuestions.length,
        status: "completed",
      });

      setFinalScore(score);
      setIsSubmitted(true);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (error) {
      console.error("Failed to submit assessment:", error);
      alert(isHindi ? "परीक्षण सबमिट करने में समस्या आई।" : "Failed to submit assessment.");
    } finally {
      setSubmitting(false);
    }
  };

  const answeredCount = Object.keys(selectedAnswers).length;
  const progressPercent = Math.round((answeredCount / assessmentQuestions.length) * 100);

  return (
    <div className="glass-page-bg flex flex-col min-h-screen">
      <Header />

      <main className="flex-1 py-6 md:py-10">
        <div className="edu-container max-w-5xl">
          {/* Breadcrumb Top Bar */}
          <div className="mb-6 flex items-center justify-between">
            <Link
              to="/student/counselling"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-gray-600 hover:text-edu-blue transition-colors"
            >
              <ArrowLeft className="h-4 w-4" />
              {isHindi ? "करियर हब पर वापस जाएं" : "Back to Counselling Hub"}
            </Link>
            {isSubmitted && (
              <Badge className="bg-emerald-600 text-white flex items-center gap-1">
                <CheckCircle2 className="h-3 w-3" />
                {isHindi ? `परीक्षण पूर्ण: ${finalScore}/15 अंक` : `Completed: ${finalScore}/15`}
              </Badge>
            )}
          </div>

          {/* Results Summary Box if already submitted */}
          {isSubmitted && (
            <div className="mb-8 rounded-2xl bg-gradient-to-r from-purple-900 via-indigo-900 to-blue-900 text-white p-6 sm:p-8 shadow-xl">
              <div className="flex flex-col sm:flex-row items-center justify-between gap-6">
                <div>
                  <div className="inline-flex items-center gap-2 rounded-full bg-white/20 px-3 py-1 text-xs font-semibold backdrop-blur-md mb-2 text-cyan-200">
                    <Award className="h-4 w-4 text-yellow-300" />
                    {isHindi ? "बुद्धि एवं जीवन कौशल समीक्षा" : "Aptitude & Decision Review"}
                  </div>
                  <h2 className="text-2xl sm:text-3xl font-extrabold mb-1">
                    {isHindi ? "आपका कुल स्कोर" : "Your Total Score"}: {finalScore} / {assessmentQuestions.length}
                  </h2>
                  <p className="text-sm text-blue-100 max-w-xl">
                    {isHindi
                      ? "बहुत बढ़िया प्रयास! यह परीक्षा आपकी स्वाभाविक तर्कशक्ति और निर्णय क्षमता दर्शाती है। नीचे प्रत्येक प्रश्न के उत्तर और व्याख्या की समीक्षा करें।"
                      : "Great job! This assessment highlights your practical reasoning and situational problem-solving. Review the explanations below."}
                  </p>
                </div>
                <div className="flex flex-col sm:flex-row gap-3">
                  <Link to="/student/counselling/roadmap">
                    <Button className="bg-emerald-500 hover:bg-emerald-600 text-white flex items-center gap-2">
                      <Compass className="h-4 w-4" />
                      {isHindi ? "करियर रोडमैप देखें" : "View Career Roadmap"}
                    </Button>
                  </Link>
                </div>
              </div>
            </div>
          )}

          {/* Main Layout: Question Card + Palette */}
          <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 mb-8">
            {/* Left 3 Columns: Active Question Card */}
            <div className="lg:col-span-3">
              <Card className="glass-card border-0 ring-1 ring-purple-100/80 shadow-md flex flex-col justify-between min-h-[460px]">
                <CardHeader>
                  <div className="flex items-center justify-between mb-2">
                    <Badge variant="outline" className="text-purple-700 border-purple-200 bg-purple-50">
                      {isHindi ? currentQ.categoryLabelHi : currentQ.categoryLabel}
                    </Badge>
                    <span className="text-xs font-semibold text-gray-500">
                      {isHindi
                        ? `प्रश्न ${currentIndex + 1} / ${assessmentQuestions.length}`
                        : `Question ${currentIndex + 1} of ${assessmentQuestions.length}`}
                    </span>
                  </div>
                  <CardTitle className="text-lg sm:text-xl font-bold text-gray-900 leading-snug">
                    {isHindi ? currentQ.questionHi : currentQ.question}
                  </CardTitle>
                </CardHeader>

                <CardContent className="space-y-3">
                  {(isHindi ? currentQ.optionsHi : currentQ.options).map((opt, optIdx) => {
                    const originalOpt = currentQ.options[optIdx];
                    const isSelected =
                      selectedAnswers[currentQ.id] === opt ||
                      selectedAnswers[currentQ.id] === originalOpt;

                    // If submitted, show correctness
                    let highlightStyle = "border-gray-200 bg-white hover:bg-gray-50";
                    if (isSubmitted) {
                      const isThisCorrect =
                        originalOpt === currentQ.correctAnswer ||
                        opt === currentQ.correctAnswerHi;
                      if (isThisCorrect) {
                        highlightStyle = "border-emerald-500 bg-emerald-50 text-emerald-900 font-semibold ring-2 ring-emerald-400/20";
                      } else if (isSelected) {
                        highlightStyle = "border-red-400 bg-red-50 text-red-900";
                      }
                    } else if (isSelected) {
                      highlightStyle = "border-purple-600 bg-purple-50 text-purple-900 font-medium ring-2 ring-purple-500/20 shadow-sm";
                    }

                    return (
                      <button
                        key={optIdx}
                        type="button"
                        onClick={() => handleSelectOption(opt)}
                        disabled={isSubmitted}
                        className={`w-full flex items-center justify-between p-3.5 sm:p-4 rounded-xl border text-left transition-all ${highlightStyle}`}
                      >
                        <span className="text-xs sm:text-sm">{opt}</span>
                        {isSelected && !isSubmitted && (
                          <div className="h-3 w-3 rounded-full bg-purple-600 shrink-0 ml-2" />
                        )}
                        {isSubmitted && (originalOpt === currentQ.correctAnswer || opt === currentQ.correctAnswerHi) && (
                          <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0 ml-2" />
                        )}
                      </button>
                    );
                  })}

                  {/* Explanation shown in review mode */}
                  {isSubmitted && (
                    <div className="mt-4 rounded-xl bg-blue-50/70 p-4 border border-blue-100 flex items-start gap-3">
                      <Lightbulb className="h-5 w-5 text-blue-600 shrink-0 mt-0.5" />
                      <div>
                        <h4 className="text-xs font-bold text-blue-900 mb-1">
                          {isHindi ? "सही दृष्टिकोण व व्याख्या:" : "Why this is effective:"}
                        </h4>
                        <p className="text-xs text-blue-800 leading-relaxed">
                          {isHindi ? currentQ.explanationHi : currentQ.explanation}
                        </p>
                      </div>
                    </div>
                  )}
                </CardContent>

                <CardFooter className="flex items-center justify-between pt-4 border-t border-gray-100">
                  <Button
                    variant="outline"
                    onClick={handlePrev}
                    disabled={currentIndex === 0}
                    className="flex items-center gap-1.5"
                  >
                    <ArrowLeft className="h-4 w-4" />
                    {isHindi ? "पिछला" : "Previous"}
                  </Button>

                  {currentIndex < assessmentQuestions.length - 1 ? (
                    <Button
                      onClick={handleNext}
                      className="bg-purple-600 hover:bg-purple-700 text-white flex items-center gap-1.5"
                    >
                      {isHindi ? "अगला" : "Next"}
                      <ArrowRight className="h-4 w-4" />
                    </Button>
                  ) : !isSubmitted ? (
                    <Button
                      onClick={calculateScoreAndSubmit}
                      disabled={submitting}
                      className="bg-emerald-600 hover:bg-emerald-700 text-white flex items-center gap-1.5"
                    >
                      {submitting ? (
                        <span>{isHindi ? "सबमिट हो रहा है..." : "Submitting..."}</span>
                      ) : (
                        <>
                          <span>{isHindi ? "परीक्षण सबमिट करें" : "Submit Assessment"}</span>
                          <CheckCircle2 className="h-4 w-4" />
                        </>
                      )}
                    </Button>
                  ) : (
                    <Link to="/student/counselling/roadmap">
                      <Button className="bg-emerald-600 hover:bg-emerald-700 text-white flex items-center gap-1.5">
                        <span>{isHindi ? "रोडमैप पर जाएं" : "Go to Roadmap"}</span>
                        <ArrowRight className="h-4 w-4" />
                      </Button>
                    </Link>
                  )}
                </CardFooter>
              </Card>
            </div>

            {/* Right Column: Question Palette */}
            <div className="lg:col-span-1">
              <Card className="glass-card border-0 ring-1 ring-gray-100 shadow-md p-4">
                <h3 className="font-bold text-sm text-gray-900 mb-3 flex items-center justify-between">
                  <span>{isHindi ? "प्रश्न पैलेट" : "Question Palette"}</span>
                  <span className="text-xs font-semibold text-purple-600">
                    {answeredCount}/{assessmentQuestions.length}
                  </span>
                </h3>
                <Progress value={progressPercent} className="h-1.5 mb-4" />

                <div className="grid grid-cols-5 gap-2">
                  {assessmentQuestions.map((q, idx) => {
                    const isAttempted = Boolean(selectedAnswers[q.id]);
                    const isCurrent = idx === currentIndex;

                    let btnStyle = "bg-gray-100 text-gray-600 hover:bg-gray-200";
                    if (isCurrent) {
                      btnStyle = "bg-purple-600 text-white font-bold ring-2 ring-purple-300";
                    } else if (isAttempted) {
                      btnStyle = "bg-emerald-100 text-emerald-800 font-medium border border-emerald-300";
                    }

                    return (
                      <button
                        key={q.id}
                        onClick={() => setCurrentIndex(idx)}
                        className={`h-9 w-full rounded-lg text-xs font-medium flex items-center justify-center transition-all ${btnStyle}`}
                      >
                        {idx + 1}
                      </button>
                    );
                  })}
                </div>

                <div className="mt-4 pt-3 border-t border-gray-100 text-[11px] text-gray-500 space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
                    <span>{isHindi ? "उत्तर दिया गया" : "Answered"}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="h-2.5 w-2.5 rounded-full bg-purple-600" />
                    <span>{isHindi ? "वर्तमान प्रश्न" : "Current Question"}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="h-2.5 w-2.5 rounded-full bg-gray-300" />
                    <span>{isHindi ? "उत्तर नहीं दिया" : "Unanswered"}</span>
                  </div>
                </div>
              </Card>
            </div>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
};

export default AssessmentPage;
