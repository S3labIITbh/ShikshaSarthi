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
  journeySteps,
  questionnaireQuestions,
  QuestionnaireQuestion,
} from "@/data/counselling/questionnaire";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Sparkles,
  HelpCircle,
  FileCheck,
  BrainCircuit,
  Compass,
} from "lucide-react";

const API_URL = import.meta.env.VITE_API_URL || "";

const QuestionnairePage: React.FC = () => {
  const navigate = useNavigate();
  const [currentStepIndex, setCurrentStepIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, any>>({});
  const [proofs, setProofs] = useState<Record<string, string>>({});
  const [followUps, setFollowUps] = useState<Record<string, string>>({});
  const [studentId, setStudentId] = useState<string>("");
  const [submitting, setSubmitting] = useState(false);
  const [completed, setCompleted] = useState(false);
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
    const id = currentUser?.studentId || parsedData.student?.studentId || parsedData.studentId;

    if (id) {
      setStudentId(id);
      // Try to load any previously saved questionnaire
      axios
        .get(`${API_URL}/api/counselling/student/${encodeURIComponent(id)}`)
        .then((res) => {
          if (res.data?.questionnaire?.responses) {
            const raw = res.data.questionnaire.responses;
            if (raw.answers) setAnswers(raw.answers);
            if (raw.proofs) setProofs(raw.proofs);
            if (raw.followUps) setFollowUps(raw.followUps);
            if (res.data.questionnaire.status === "completed") setCompleted(true);
          }
        })
        .catch((err) => {
          console.warn("Could not prefill questionnaire:", err);
        });
    }
  }, []);

  const currentStep = journeySteps[currentStepIndex];
  const stepQuestions: QuestionnaireQuestion[] = questionnaireQuestions.filter((q) =>
    currentStep.questionIds.includes(q.id)
  );

  const handleSelectOption = (question: QuestionnaireQuestion, value: string) => {
    if (question.type === "multi-select") {
      const current = (answers[question.id] as string[]) || [];
      const max = question.maxSelections || 3;
      if (current.includes(value)) {
        setAnswers({
          ...answers,
          [question.id]: current.filter((v) => v !== value),
        });
      } else {
        if (current.length < max) {
          setAnswers({
            ...answers,
            [question.id]: [...current, value],
          });
        }
      }
    } else {
      // Single select or scale or conditional
      setAnswers({
        ...answers,
        [question.id]: value,
      });
    }
  };

  const handleProofChange = (questionId: string, text: string) => {
    setProofs({
      ...proofs,
      [questionId]: text,
    });
  };

  const handleFollowUpChange = (questionId: string, text: string) => {
    setFollowUps({
      ...followUps,
      [questionId]: text,
    });
  };

  const handleNext = () => {
    if (currentStepIndex < journeySteps.length - 1) {
      setCurrentStepIndex(currentStepIndex + 1);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } else {
      handleSubmit();
    }
  };

  const handlePrev = () => {
    if (currentStepIndex > 0) {
      setCurrentStepIndex(currentStepIndex - 1);
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const handleSubmit = async () => {
    if (!studentId) {
      alert(isHindi ? "विद्यार्थी सत्र नहीं मिला। कृपया दोबारा लॉगिन करें।" : "Student session not found. Please login again.");
      return;
    }

    setSubmitting(true);
    try {
      await axios.post(`${API_URL}/api/counselling/student/${encodeURIComponent(studentId)}/questionnaire`, {
        responses: {
          answers,
          proofs,
          followUps,
        },
        status: "completed",
      });
      setCompleted(true);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (error) {
      console.error("Failed to submit questionnaire:", error);
      alert(isHindi ? "प्रश्नावली सबमिट करने में समस्या आई।" : "Failed to submit questionnaire. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const stepProgress = Math.round(((currentStepIndex + 1) / journeySteps.length) * 100);

  if (completed) {
    return (
      <div className="glass-page-bg flex flex-col min-h-screen">
        <Header />
        <main className="flex-1 py-12">
          <div className="edu-container max-w-2xl">
            <Card className="glass-card border-0 ring-1 ring-emerald-200 shadow-xl text-center p-6 sm:p-8">
              <div className="mx-auto mb-4 flex h-20 w-20 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
                <CheckCircle2 className="h-10 w-10" />
              </div>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-900 mb-2">
                {isHindi ? "शानदार! भाग 1 पूरा हुआ" : "Splendid! Part 1 Completed"}
              </h1>
              <p className="text-gray-600 mb-6 text-sm sm:text-base leading-relaxed">
                {isHindi
                  ? "आपने अपनी रुचियों और प्राथमिकताओं को सफलतापूर्वक दर्ज कर लिया है। अब भाग 2 (बुद्धि एवं जीवन कौशल परीक्षण) देकर अपना करियर प्रोफाइल पूरा करें।"
                  : "Your self-discovery responses have been recorded successfully. Proceed to Part 2 (Brain & Life Assessment) to complete your guidance profile."}
              </p>

              <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
                <Link to="/student/counselling/assessment" className="w-full sm:w-auto">
                  <Button className="w-full bg-purple-600 hover:bg-purple-700 text-white flex items-center justify-center gap-2">
                    <BrainCircuit className="h-4 w-4" />
                    {isHindi ? "भाग 2: बुद्धि परीक्षण शुरू करें" : "Proceed to Part 2 Assessment"}
                  </Button>
                </Link>
                <Link to="/student/counselling" className="w-full sm:w-auto">
                  <Button variant="outline" className="w-full">
                    {isHindi ? "करियर हब पर लौटें" : "Return to Counselling Hub"}
                  </Button>
                </Link>
              </div>
            </Card>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  return (
    <div className="glass-page-bg flex flex-col min-h-screen">
      <Header />

      <main className="flex-1 py-6 md:py-10">
        <div className="edu-container max-w-4xl">
          {/* Top Navigation */}
          <div className="mb-6 flex items-center justify-between">
            <Link
              to="/student/counselling"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-gray-600 hover:text-edu-blue transition-colors"
            >
              <ArrowLeft className="h-4 w-4" />
              {isHindi ? "करियर हब पर वापस जाएं" : "Back to Counselling Hub"}
            </Link>
            <Badge variant="outline" className="text-blue-700 border-blue-200 bg-blue-50">
              {isHindi ? `चरण ${currentStepIndex + 1} / ${journeySteps.length}` : `Step ${currentStepIndex + 1} of ${journeySteps.length}`}
            </Badge>
          </div>

          {/* Stepper Wizard Bar */}
          <div className="mb-8 bg-white/70 backdrop-blur-md rounded-2xl p-4 sm:p-6 border border-gray-100 shadow-sm">
            <div className="flex items-center justify-between mb-3 text-xs sm:text-sm font-semibold text-gray-800">
              <span className="flex items-center gap-1.5">
                <span className="text-lg">{currentStep.icon}</span>
                {isHindi ? currentStep.labelHi : currentStep.label}
              </span>
              <span className="text-blue-600 font-bold">{stepProgress}%</span>
            </div>
            <Progress value={stepProgress} className="h-2.5" />

            {/* Step icons bar */}
            <div className="mt-4 grid grid-cols-5 gap-2 text-center">
              {journeySteps.map((step, idx) => {
                const isActive = idx === currentStepIndex;
                const isPassed = idx < currentStepIndex;
                return (
                  <button
                    key={step.id}
                    onClick={() => setCurrentStepIndex(idx)}
                    className={`flex flex-col items-center justify-center p-1.5 rounded-xl transition-all text-[11px] ${
                      isActive
                        ? "bg-blue-600 text-white font-bold shadow-md"
                        : isPassed
                        ? "text-blue-700 font-medium hover:bg-blue-50"
                        : "text-gray-400 hover:text-gray-600"
                    }`}
                  >
                    <span className="text-base sm:text-lg mb-0.5">{step.icon}</span>
                    <span className="truncate max-w-[60px] sm:max-w-none">
                      {isHindi ? step.labelHi.split(" ")[0] : step.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Question Cards Container */}
          <div className="space-y-6 mb-8">
            {stepQuestions.map((q) => {
              const currentVal = answers[q.id];
              const isMulti = q.type === "multi-select";
              const selectedList: string[] = isMulti ? currentVal || [] : [];
              const maxSel = isMulti ? q.maxSelections || 3 : 1;

              return (
                <Card key={q.id} className="glass-card border-0 ring-1 ring-blue-100/80 shadow-md">
                  <CardHeader className="pb-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-2">
                        <span className="text-2xl">{q.icon}</span>
                        <div>
                          <CardTitle className="text-base sm:text-lg text-gray-900 leading-snug">
                            {isHindi ? q.questionHi || q.question : q.question}
                          </CardTitle>
                          <p className="text-xs text-gray-500 mt-0.5">
                            {isHindi ? q.categoryHi || q.category : q.category}
                          </p>
                        </div>
                      </div>
                      {isMulti && (
                        <Badge variant="secondary" className="shrink-0 text-xs">
                          {selectedList.length}/{maxSel} {isHindi ? "चुने गए" : "selected"}
                        </Badge>
                      )}
                    </div>
                  </CardHeader>

                  <CardContent className="space-y-4 pt-2">
                    {/* Render Options */}
                    {"options" in q && q.options && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {q.options.map((opt) => {
                          const isSelected = isMulti
                            ? selectedList.includes(opt.value)
                            : currentVal === opt.value;

                          return (
                            <button
                              key={opt.value}
                              type="button"
                              onClick={() => handleSelectOption(q, opt.value)}
                              className={`flex items-center gap-3 p-3.5 rounded-xl border text-left transition-all ${
                                isSelected
                                  ? "border-blue-600 bg-blue-50/80 ring-2 ring-blue-500/20 shadow-sm"
                                  : "border-gray-200 bg-white/60 hover:bg-gray-50 hover:border-gray-300"
                              }`}
                            >
                              <span className="text-xl shrink-0">{opt.icon || "•"}</span>
                              <span
                                className={`text-xs sm:text-sm font-medium ${
                                  isSelected ? "text-blue-900" : "text-gray-700"
                                }`}
                              >
                                {isHindi ? opt.labelHi || opt.label : opt.label}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    )}

                    {/* Scale Question Details */}
                    {q.type === "scale" && (
                      <div className="space-y-2">
                        {q.options.map((opt) => {
                          const isSelected = currentVal === opt.value;
                          return (
                            <button
                              key={opt.value}
                              type="button"
                              onClick={() => handleSelectOption(q, opt.value)}
                              className={`w-full flex items-center justify-between p-3.5 rounded-xl border text-left transition-all ${
                                isSelected
                                  ? "border-blue-600 bg-blue-50/80 ring-2 ring-blue-500/20"
                                  : "border-gray-200 bg-white hover:bg-gray-50"
                              }`}
                            >
                              <span className="text-sm font-medium text-gray-800">
                                {isHindi ? opt.labelHi || opt.label : opt.label}
                              </span>
                              <span className="text-lg">{opt.icon}</span>
                            </button>
                          );
                        })}
                      </div>
                    )}

                    {/* Real-life proof example input (e.g. q4) */}
                    {"proofPrompt" in q && q.proofPrompt && (
                      <div className="mt-4 rounded-xl bg-blue-50/50 p-4 border border-blue-100">
                        <label className="block text-xs font-semibold text-blue-900 mb-1.5 flex items-center gap-1.5">
                          <FileCheck className="h-4 w-4 text-blue-600" />
                          {isHindi ? q.proofPromptHi || q.proofPrompt : q.proofPrompt}
                        </label>
                        <textarea
                          rows={2}
                          value={proofs[q.id] || ""}
                          onChange={(e) => handleProofChange(q.id, e.target.value)}
                          placeholder={
                            isHindi
                              ? "यहाँ अपने अनुभव का संक्षिप्त विवरण लिखें (वैकल्पिक)..."
                              : "Briefly share your experience or project example (optional)..."
                          }
                          className="w-full text-xs sm:text-sm rounded-lg border border-gray-200 p-2.5 focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
                        />
                      </div>
                    )}

                    {/* Conditional follow-up prompt (e.g. q7) */}
                    {q.type === "conditional" && q.followUp && currentVal === q.followUp.triggerValue && (
                      <div className="mt-4 rounded-xl bg-purple-50/50 p-4 border border-purple-100">
                        <label className="block text-xs font-semibold text-purple-900 mb-1.5">
                          {isHindi ? q.followUp.question.questionHi || q.followUp.question.question : q.followUp.question.question}
                        </label>
                        <input
                          type="text"
                          value={followUps[q.id] || ""}
                          onChange={(e) => handleFollowUpChange(q.id, e.target.value)}
                          placeholder={
                            isHindi
                              ? q.followUp.question.placeholderHi || q.followUp.question.placeholder
                              : q.followUp.question.placeholder
                          }
                          className="w-full text-xs sm:text-sm rounded-lg border border-gray-200 p-2.5 focus:outline-none focus:ring-2 focus:ring-purple-500 bg-white"
                        />
                      </div>
                    )}
                  </CardContent>
                </Card>
              );
            })}
          </div>

          {/* Navigation Controls */}
          <div className="flex items-center justify-between gap-4">
            <Button
              variant="outline"
              onClick={handlePrev}
              disabled={currentStepIndex === 0}
              className="flex items-center gap-2"
            >
              <ArrowLeft className="h-4 w-4" />
              {isHindi ? "पिछला चरण" : "Previous Step"}
            </Button>

            <Button
              onClick={handleNext}
              disabled={submitting}
              className="bg-blue-600 hover:bg-blue-700 text-white flex items-center gap-2 px-6"
            >
              {submitting ? (
                <span>{isHindi ? "सुरक्षित हो रहा है..." : "Saving..."}</span>
              ) : currentStepIndex === journeySteps.length - 1 ? (
                <>
                  <span>{isHindi ? "सबमिट करें और पूरा करें" : "Submit & Complete"}</span>
                  <CheckCircle2 className="h-4 w-4" />
                </>
              ) : (
                <>
                  <span>{isHindi ? "अगला चरण" : "Next Step"}</span>
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </Button>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
};

export default QuestionnairePage;
