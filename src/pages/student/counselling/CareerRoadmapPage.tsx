import React, { useState, useEffect, useMemo } from "react";
import { Link } from "react-router-dom";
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
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  STREAM_CATEGORIES,
  CAREER_ROADMAP_ITEMS,
  CareerStreamOption,
} from "@/data/counselling/career-roadmap-data";
import {
  ArrowLeft,
  Compass,
  Search,
  GraduationCap,
  Sparkles,
  BookOpen,
  Award,
  TrendingUp,
  Briefcase,
  ChevronRight,
  Target,
  ExternalLink,
  Layers,
  GitFork,
  LayoutGrid,
  Cpu,
  Wrench,
  HeartPulse,
  Shield,
  ArrowDown,
} from "lucide-react";

const CareerRoadmapPage: React.FC = () => {
  const [viewMode, setViewMode] = useState<"diagram" | "tree" | "grid">("diagram");
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [activeItem, setActiveItem] = useState<CareerStreamOption | null>(null);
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

  const findItem = (id: string) => CAREER_ROADMAP_ITEMS.find((item) => item.id === id);

  const filteredItems = useMemo(() => {
    return CAREER_ROADMAP_ITEMS.filter((item) => {
      const matchesCategory =
        selectedCategory === "all" || item.category === selectedCategory;

      const query = searchQuery.toLowerCase().trim();
      if (!query) return matchesCategory;

      return (
        item.name.toLowerCase().includes(query) ||
        item.nameHi.toLowerCase().includes(query) ||
        item.shortDesc.toLowerCase().includes(query) ||
        item.shortDescHi.toLowerCase().includes(query) ||
        item.careerRoles.some((r) => r.toLowerCase().includes(query)) ||
        item.careerRolesHi.some((r) => r.toLowerCase().includes(query)) ||
        item.keyEntranceExams.some((e) => e.toLowerCase().includes(query))
      );
    });
  }, [selectedCategory, searchQuery]);

  return (
    <div className="glass-page-bg flex flex-col min-h-screen">
      <Header />

      <main className="flex-1 py-6 md:py-10">
        <div className="edu-container max-w-7xl">
          {/* Top Bar */}
          <div className="mb-6 flex items-center justify-between">
            <Link
              to="/student/counselling"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-gray-600 hover:text-edu-blue transition-colors"
            >
              <ArrowLeft className="h-4 w-4" />
              {isHindi ? "करियर हब पर वापस जाएं" : "Back to Counselling Hub"}
            </Link>
            <Badge className="bg-emerald-600 text-white">
              {CAREER_ROADMAP_ITEMS.length} {isHindi ? "करियर मार्ग उपलब्ध" : "Pathways Available"}
            </Badge>
          </div>

          {/* Header Banner */}
          <div className="rounded-2xl bg-gradient-to-r from-emerald-800 via-teal-800 to-blue-900 text-white p-6 sm:p-8 shadow-xl mb-8">
            <div className="max-w-3xl">
              <div className="inline-flex items-center gap-2 rounded-full bg-white/20 px-3 py-1 text-xs font-semibold backdrop-blur-md mb-3 text-emerald-200">
                <Compass className="h-4 w-4 text-emerald-300" />
                {isHindi ? "10वीं के बाद के सभी रास्ते" : "Post-10th Educational Flowchart & Roadmaps"}
              </div>
              <h1 className="text-2xl sm:text-4xl font-extrabold mb-2">
                {isHindi ? "करियर रोडमैप एक्सप्लोरर" : "Interactive Career Roadmap Explorer"}
              </h1>
              <p className="text-emerald-100 text-sm sm:text-base leading-relaxed">
                {isHindi
                  ? "अपनी रुचि के अनुसार इंटरमीडिएट (साइंस, कॉमर्स, आर्ट्स), पॉलिटेक्निक, आईटीआई ट्रेड्स, पैरामेडिकल और डिफेंस के सभी मार्गों का फ्लोचार्ट व विस्तृत विवरण देखें।"
                  : "Explore complete post-10th pathways across Intermediate streams, Polytechnic Engineering diplomas, ITI Craftsman trades, Paramedical, and Direct Employment."}
              </p>
            </div>
          </div>

          {/* View Mode Toggle Switcher */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
            <div className="inline-flex p-1 rounded-xl bg-slate-200/80 border border-slate-300">
              <button
                onClick={() => setViewMode("diagram")}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs sm:text-sm font-bold transition-all ${
                  viewMode === "diagram"
                    ? "bg-white text-indigo-700 shadow-sm"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <Layers className="h-4 w-4" />
                {isHindi ? "फ्लोचार्ट आरेख" : "Flowchart Diagram"}
              </button>
              <button
                onClick={() => setViewMode("tree")}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs sm:text-sm font-bold transition-all ${
                  viewMode === "tree"
                    ? "bg-white text-indigo-700 shadow-sm"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <GitFork className="h-4 w-4" />
                {isHindi ? "वृक्ष पदानुक्रम" : "Tree Hierarchy"}
              </button>
              <button
                onClick={() => setViewMode("grid")}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs sm:text-sm font-bold transition-all ${
                  viewMode === "grid"
                    ? "bg-white text-indigo-700 shadow-sm"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <LayoutGrid className="h-4 w-4" />
                {isHindi ? "कार्ड ग्रिड" : "Cards Grid"}
              </button>
            </div>

            {/* Quick helper badge */}
            <span className="text-xs text-slate-500 font-medium">
              {isHindi
                ? "💡 किसी भी बॉक्स पर क्लिक करके परीक्षाएँ, विषय व नौकरियाँ देखें"
                : "💡 Click any pathway box to view exams, subjects, and career roles"}
            </span>
          </div>

          {/* ────────────────── VIEW 1: FLOWCHART DIAGRAM ────────────────── */}
          {viewMode === "diagram" && (
            <div className="space-y-8 select-none">
              {/* Central Hub: AFTER 10TH CLASS */}
              <div className="text-center flex flex-col items-center">
                <div className="px-8 py-3.5 rounded-2xl bg-gradient-to-r from-indigo-600 via-indigo-700 to-violet-700 text-white font-bold text-base sm:text-lg tracking-wider uppercase shadow-lg shadow-indigo-500/25 border-2 border-indigo-300/40">
                  {isHindi ? "10वीं कक्षा के बाद (AFTER 10TH CLASS)" : "AFTER 10TH CLASS"}
                </div>
                <div className="w-0.5 h-6 bg-gradient-to-b from-indigo-500 to-indigo-400" />
                <div className="w-2.5 h-2.5 rotate-45 border-r-2 border-b-2 border-indigo-500 -mt-1.5" />
              </div>

              {/* Responsive Flowchart Columns Container */}
              <div className="overflow-x-auto pb-6 pt-2">
                <div className="min-w-[1060px] space-y-8">
                  {/* Primary 5 Streams Header Row */}
                  <div className="grid grid-cols-5 gap-4">
                    {/* 1. Intermediate */}
                    <div className="flex flex-col items-center">
                      <div className="w-full py-2.5 px-3 rounded-xl bg-indigo-600 text-white text-center font-bold text-xs uppercase tracking-wide shadow-md border border-indigo-400/40">
                        {isHindi ? "1. इंटरमीडिएट" : "1. INTERMEDIATE"}
                        <div className="text-[10px] font-normal text-indigo-200">
                          {isHindi ? "(2 वर्ष - 10+2)" : "(2 Years / +2)"}
                        </div>
                      </div>
                      <div className="w-0.5 h-4 bg-indigo-500" />
                      <div className="w-2 h-2 rotate-45 border-r-2 border-b-2 border-indigo-500 -mt-1" />
                    </div>

                    {/* 2. Polytechnic */}
                    <div className="flex flex-col items-center">
                      <div className="w-full py-2.5 px-3 rounded-xl bg-cyan-600 text-white text-center font-bold text-xs uppercase tracking-wide shadow-md border border-cyan-400/40">
                        {isHindi ? "2. पॉलिटेक्निक" : "2. POLYTECHNIC"}
                        <div className="text-[10px] font-normal text-cyan-200">
                          {isHindi ? "(3 वर्ष डिप्लोमा)" : "(3-Yr Diploma)"}
                        </div>
                      </div>
                      <div className="w-0.5 h-4 bg-cyan-500" />
                      <div className="w-2 h-2 rotate-45 border-r-2 border-b-2 border-cyan-500 -mt-1" />
                    </div>

                    {/* 3. ITI Craftsman */}
                    <div className="flex flex-col items-center">
                      <div className="w-full py-2.5 px-3 rounded-xl bg-amber-600 text-white text-center font-bold text-xs uppercase tracking-wide shadow-md border border-amber-400/40">
                        {isHindi ? "3. आईटीआई ट्रेड्स" : "3. ITI TRADES"}
                        <div className="text-[10px] font-normal text-amber-200">
                          {isHindi ? "(1-2 वर्ष - शिल्पकार)" : "(1-2 Yr Craftsman)"}
                        </div>
                      </div>
                      <div className="w-0.5 h-4 bg-amber-500" />
                      <div className="w-2 h-2 rotate-45 border-r-2 border-b-2 border-amber-500 -mt-1" />
                    </div>

                    {/* 4. Paramedical */}
                    <div className="flex flex-col items-center">
                      <div className="w-full py-2.5 px-3 rounded-xl bg-emerald-600 text-white text-center font-bold text-xs uppercase tracking-wide shadow-md border border-emerald-400/40">
                        {isHindi ? "4. पैरामेडिकल" : "4. PARAMEDICAL"}
                        <div className="text-[10px] font-normal text-emerald-200">
                          {isHindi ? "(2-3 वर्ष स्वास्थ्य)" : "(2-3 Yr Healthcare)"}
                        </div>
                      </div>
                      <div className="w-0.5 h-4 bg-emerald-500" />
                      <div className="w-2 h-2 rotate-45 border-r-2 border-b-2 border-emerald-500 -mt-1" />
                    </div>

                    {/* 5. Short Term / Defense */}
                    <div className="flex flex-col items-center">
                      <div className="w-full py-2.5 px-3 rounded-xl bg-violet-600 text-white text-center font-bold text-xs uppercase tracking-wide shadow-md border border-violet-400/40">
                        {isHindi ? "5. व्यावसायिक / सुरक्षा" : "5. SKILL & DEFENSE"}
                        <div className="text-[10px] font-normal text-violet-200">
                          {isHindi ? "(प्रत्यक्ष रोजगार)" : "(Direct Careers)"}
                        </div>
                      </div>
                      <div className="w-0.5 h-4 bg-violet-500" />
                      <div className="w-2 h-2 rotate-45 border-r-2 border-b-2 border-violet-500 -mt-1" />
                    </div>
                  </div>

                  {/* Flowchart Detailed Sub-boxes Row */}
                  <div className="grid grid-cols-5 gap-4 items-start">
                    {/* Column 1: Intermediate Options */}
                    <div className="space-y-3">
                      {[
                        { id: "inter-mpc", code: "MPC", name: isHindi ? "गणित, भौतिकी, रसायन" : "Maths, Physics, Chem", path: isHindi ? "IIT-JEE, B.Tech, NDA, Navy" : "IIT-JEE, B.Tech, NDA" },
                        { id: "inter-bipc", code: "BiPC", name: isHindi ? "जीव विज्ञान, भौतिकी, रसायन" : "Biology, Physics, Chem", path: isHindi ? "NEET, MBBS, BDS, B.Pharm" : "NEET, MBBS, Pharmacy" },
                        { id: "inter-cec", code: "CEC/MEC", name: isHindi ? "वाणिज्य, अर्थशास्त्र, गणित" : "Commerce & Economics", path: isHindi ? "CA, CS, B.Com, BBA, Bank" : "CA, CS, B.Com, Banking" },
                        { id: "inter-hec", code: "HEC", name: isHindi ? "मानविकी, कला, इतिहास" : "Humanities & Arts", path: isHindi ? "UPSC, Civil Services, Law" : "UPSC, Law (BA LLB)" },
                        { id: "inter-agri", code: "Agri", name: isHindi ? "कृषि विज्ञान (AgTech)" : "Agriculture Sciences", path: isHindi ? "B.Sc Agri, Horticulture" : "B.Sc Agriculture" },
                      ].map((sub) => (
                        <div
                          key={sub.id}
                          onClick={() => {
                            const it = findItem(sub.id) || findItem("inter-mpc");
                            if (it) setActiveItem(it);
                          }}
                          className="p-3 rounded-xl bg-white border-2 border-indigo-200 hover:border-indigo-600 hover:shadow-md cursor-pointer transition-all space-y-1"
                        >
                          <div className="flex items-center justify-between">
                            <span className="font-bold text-xs text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded">
                              {sub.code}
                            </span>
                            <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
                          </div>
                          <p className="text-xs font-semibold text-slate-800">{sub.name}</p>
                          <p className="text-[11px] text-slate-500 font-medium">{sub.path}</p>
                        </div>
                      ))}
                    </div>

                    {/* Column 2: Polytechnic Diploma */}
                    <div className="space-y-3">
                      {[
                        { id: "poly-cs", title: isHindi ? "कंप्यूटर / IT डिप्लोमा" : "Computer Science / IT", target: isHindi ? "सॉफ्टवेयर व ऐप डेवलपर" : "Software & Web Developer" },
                        { id: "poly-mech", title: isHindi ? "मैकेनिकल इंजीनियरिंग" : "Mechanical Engg", target: isHindi ? "ऑटोमोबाइल, विनिर्माण" : "Automobile & Manufacturing" },
                        { id: "poly-civil", title: isHindi ? "सिविल इंजीनियरिंग" : "Civil Engineering", target: isHindi ? "भवन निर्माण, स्मार्ट रोड" : "Construction & Infrastructure" },
                        { id: "poly-electrical", title: isHindi ? "इलेक्ट्रिकल इंजीनियरिंग" : "Electrical Engg", target: isHindi ? "पावर ग्रिड, इलेक्ट्रॉनिक्स" : "Power Grid, Electronics" },
                      ].map((sub) => (
                        <div
                          key={sub.id}
                          onClick={() => {
                            const it = findItem(sub.id) || findItem("poly-cs");
                            if (it) setActiveItem(it);
                          }}
                          className="p-3 rounded-xl bg-white border-2 border-cyan-200 hover:border-cyan-600 hover:shadow-md cursor-pointer transition-all space-y-1"
                        >
                          <span className="font-bold text-xs text-cyan-800 bg-cyan-50 px-2 py-0.5 rounded inline-block">
                            3 Yr Diploma
                          </span>
                          <p className="text-xs font-semibold text-slate-800">{sub.title}</p>
                          <p className="text-[11px] text-slate-500">
                            {sub.target} | {isHindi ? "B.Tech में सीधा प्रवेश (Lateral)" : "Lateral B.Tech entry"}
                          </p>
                        </div>
                      ))}
                    </div>

                    {/* Column 3: ITI Craftsman Trades */}
                    <div className="space-y-3">
                      {[
                        { id: "iti-electrician", title: isHindi ? "इलेक्ट्रीशियन ट्रेड" : "Electrician Trade", dur: "2 Years", desc: isHindi ? "घरेलू व औद्योगिक वायरिंग, रेलवे" : "Industrial Wiring, Railway" },
                        { id: "iti-fitter", title: isHindi ? "फिटर ट्रेड" : "Fitter Trade", dur: "2 Years", desc: isHindi ? "मशीनरी असेंबली, प्लांट" : "Plant & Machine Assembly" },
                        { id: "iti-copa", title: isHindi ? "COPA (कंप्यूटर ऑपरेटर)" : "COPA Computer Operator", dur: "1 Year", desc: isHindi ? "डाटा एंट्री, ऑफिस ऑटोमेशन" : "Data Entry & Office Tech" },
                        { id: "iti-welder", title: isHindi ? "वेल्डर ट्रेड" : "Welder Trade", dur: "1 Year", desc: isHindi ? "फैब्रिकेशन, स्टील प्लांट्स" : "Fabrication & Fabrication" },
                      ].map((sub) => (
                        <div
                          key={sub.id}
                          onClick={() => {
                            const it = findItem(sub.id) || findItem("iti-electrician");
                            if (it) setActiveItem(it);
                          }}
                          className="p-3 rounded-xl bg-white border-2 border-amber-200 hover:border-amber-600 hover:shadow-md cursor-pointer transition-all space-y-1"
                        >
                          <span className="font-bold text-xs text-amber-800 bg-amber-50 px-2 py-0.5 rounded inline-block">
                            {sub.dur} ITI
                          </span>
                          <p className="text-xs font-semibold text-slate-800">{sub.title}</p>
                          <p className="text-[11px] text-slate-500">{sub.desc}</p>
                        </div>
                      ))}
                    </div>

                    {/* Column 4: Paramedical */}
                    <div className="space-y-3">
                      {[
                        { id: "paramedical-dmlt", title: isHindi ? "DMLT (मेडिकल लैब टेक)" : "DMLT Medical Lab Tech", desc: isHindi ? "रक्त व पैथोलॉजी परीक्षण" : "Blood & Pathology Diagnostics" },
                        { id: "paramedical-radiology", title: isHindi ? "एक्स-रे व रेडियोलॉजी" : "X-Ray & Radiology Tech", desc: isHindi ? "अस्पताल इमेजिंग स्कैनर" : "Hospital Imaging & Scans" },
                        { id: "paramedical-pharmacy", title: isHindi ? "डी.फार्मा (D.Pharm)" : "Diploma in Pharmacy", desc: isHindi ? "दवा वितरण, मेडिकल स्टोर" : "Medicines & Retail Pharmacy" },
                        { id: "paramedical-nursing", title: isHindi ? "एएनएम / जीएनएम नर्सिंग" : "ANM / GNM Nursing", desc: isHindi ? "रोगी देखभाल व क्लिनिक" : "Patient Care & Hospitals" },
                      ].map((sub) => (
                        <div
                          key={sub.id}
                          onClick={() => {
                            const it = findItem(sub.id) || findItem("paramedical-dmlt");
                            if (it) setActiveItem(it);
                          }}
                          className="p-3 rounded-xl bg-white border-2 border-emerald-200 hover:border-emerald-600 hover:shadow-md cursor-pointer transition-all space-y-1"
                        >
                          <span className="font-bold text-xs text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded inline-block">
                            Hospital Tech
                          </span>
                          <p className="text-xs font-semibold text-slate-800">{sub.title}</p>
                          <p className="text-[11px] text-slate-500">{sub.desc}</p>
                        </div>
                      ))}
                    </div>

                    {/* Column 5: Defense & Short-Term */}
                    <div className="space-y-3">
                      {[
                        { id: "defense-army", title: isHindi ? "भारतीय सेना / वायुसेना" : "Indian Army / Air Force", desc: isHindi ? "सैनिक सामान्य ड्यूटी (GD), एयरमेन" : "Soldier GD, Tradesman, Airmen" },
                        { id: "vocational-police", title: isHindi ? "राज्य पुलिस भर्ती" : "State Police Recruitment", desc: isHindi ? "कांस्टेबल व होमगार्ड भर्ती" : "Constable, Homeguard exams" },
                        { id: "vocational-railways", title: isHindi ? "रेलवे भर्ती (RRB)" : "Railway Recruitment (RRB)", desc: isHindi ? "असिस्टेंट लोको पायलट, ग्रुप D" : "ALP Assistant Loco Pilot, Group D" },
                        { id: "vocational-digital", title: isHindi ? "डिजिटल कौशल व स्वरोजगार" : "Digital Skills & Freelance", desc: isHindi ? "ग्राफिक डिजाइन, ई-कॉमर्स" : "Graphic Design, Local Retail" },
                      ].map((sub) => (
                        <div
                          key={sub.id}
                          onClick={() => {
                            const it = findItem(sub.id) || findItem("defense-army");
                            if (it) setActiveItem(it);
                          }}
                          className="p-3 rounded-xl bg-white border-2 border-violet-200 hover:border-violet-600 hover:shadow-md cursor-pointer transition-all space-y-1"
                        >
                          <span className="font-bold text-xs text-violet-800 bg-violet-50 px-2 py-0.5 rounded inline-block">
                            Direct Career
                          </span>
                          <p className="text-xs font-semibold text-slate-800">{sub.title}</p>
                          <p className="text-[11px] text-slate-500">{sub.desc}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ────────────────── VIEW 2: TREE HIERARCHY ────────────────── */}
          {viewMode === "tree" && (
            <div className="space-y-6">
              {[
                { title: isHindi ? "इंटरमीडिएट (10+2) उच्चतर माध्यमिक" : "Intermediate (10+2) Higher Secondary", category: "intermediate", icon: GraduationCap, color: "indigo" },
                { title: isHindi ? "पॉलिटेक्निक इंजीनियरिंग डिप्लोमा" : "Polytechnic Engineering Diplomas", category: "polytechnic", icon: Cpu, color: "cyan" },
                { title: isHindi ? "आईटीआई औद्योगिक शिल्पकार ट्रेड्स" : "Industrial Training Institute (ITI) Trades", category: "iti", icon: Wrench, color: "amber" },
                { title: isHindi ? "पैरामेडिकल एवं स्वास्थ्य विज्ञान" : "Paramedical & Allied Health Sciences", category: "paramedical", icon: HeartPulse, color: "emerald" },
                { title: isHindi ? "रक्षा सेवाएँ एवं सरकारी प्रतियोगिताएँ" : "Defense, Police & Direct Career Pathways", category: "defense", icon: Shield, color: "violet" },
              ].map((branch) => {
                const branchItems = CAREER_ROADMAP_ITEMS.filter((i) => i.category === branch.category);
                const IconComponent = branch.icon;

                return (
                  <Card key={branch.category} className="glass-card border-slate-200">
                    <CardHeader className="pb-3 border-b border-slate-100">
                      <div className="flex items-center gap-2.5">
                        <div className="h-8 w-8 rounded-lg bg-indigo-100 text-indigo-700 flex items-center justify-center">
                          <IconComponent className="h-4 w-4" />
                        </div>
                        <CardTitle className="text-base font-bold text-slate-900">
                          {branch.title}
                        </CardTitle>
                      </div>
                    </CardHeader>
                    <CardContent className="pt-4">
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                        {branchItems.map((item) => (
                          <div
                            key={item.id}
                            onClick={() => setActiveItem(item)}
                            className="p-3 rounded-lg border border-slate-200/80 bg-white hover:border-indigo-400 hover:shadow-sm cursor-pointer transition-all space-y-1"
                          >
                            <div className="flex justify-between items-start">
                              <h4 className="text-xs font-bold text-slate-800">
                                {isHindi ? item.nameHi : item.name}
                              </h4>
                              <span className="text-[10px] font-semibold text-slate-500">
                                {isHindi ? item.durationHi : item.duration}
                              </span>
                            </div>
                            <p className="text-[11px] text-slate-600 line-clamp-2">
                              {isHindi ? item.shortDescHi : item.shortDesc}
                            </p>
                            <p className="text-[10px] font-semibold text-indigo-600 pt-1">
                              {isHindi ? "नौकरियां:" : "Jobs:"}{" "}
                              {(isHindi ? item.careerRolesHi : item.careerRoles).slice(0, 2).join(", ")}
                            </p>
                          </div>
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}

          {/* ────────────────── VIEW 3: CARDS GRID ────────────────── */}
          {viewMode === "grid" && (
            <div>
              {/* Search & Category Filter Bar */}
              <div className="mb-6 space-y-4">
                <div className="relative max-w-md">
                  <Search className="absolute left-3.5 top-3 h-4 w-4 text-gray-400" />
                  <input
                    type="text"
                    placeholder={
                      isHindi
                        ? "करियर, विषय या परीक्षा खोजें (उदा. Engineer, Doctor, NDA, CUET)..."
                        : "Search careers, subjects, or exams (e.g. Engineer, Doctor, NDA, CUET)..."
                    }
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-gray-200 bg-white shadow-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 text-sm"
                  />
                </div>

                <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-thin">
                  {STREAM_CATEGORIES.map((cat) => {
                    const isActive = selectedCategory === cat.key;
                    return (
                      <button
                        key={cat.key}
                        onClick={() => setSelectedCategory(cat.key)}
                        className={`shrink-0 px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all ${
                          isActive
                            ? "bg-emerald-600 text-white shadow-md"
                            : "bg-white/80 text-gray-700 hover:bg-gray-100 border border-gray-200"
                        }`}
                      >
                        {isHindi ? cat.titleHi : cat.title}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Pathways Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-12">
                {filteredItems.map((item) => (
                  <Card
                    key={item.id}
                    className="glass-card border-0 ring-1 ring-gray-200/80 hover:shadow-xl hover:-translate-y-1 transition-all flex flex-col justify-between group cursor-pointer"
                    onClick={() => setActiveItem(item)}
                  >
                    <CardHeader className="pb-3">
                      <div className="flex items-start justify-between gap-2 mb-2">
                        <Badge variant="outline" className="text-emerald-700 border-emerald-200 bg-emerald-50 text-[11px]">
                          {item.badge}
                        </Badge>
                        <span className="text-[11px] font-semibold text-gray-500">
                          {isHindi ? item.durationHi : item.duration}
                        </span>
                      </div>
                      <CardTitle className="text-lg font-bold text-gray-900 group-hover:text-emerald-600 transition-colors">
                        {isHindi ? item.nameHi : item.name}
                      </CardTitle>
                      <CardDescription className="line-clamp-2 text-xs text-gray-600">
                        {isHindi ? item.shortDescHi : item.shortDesc}
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-3 pb-3">
                      <div>
                        <p className="text-[11px] font-bold uppercase tracking-wider text-gray-400 mb-1">
                          {isHindi ? "प्रमुख विषय / ट्रेड्स" : "Subjects / Trades"}
                        </p>
                        <div className="flex flex-wrap gap-1">
                          {(isHindi ? item.subjectsOrTradesHi : item.subjectsOrTrades).slice(0, 3).map((sub, idx) => (
                            <span key={idx} className="rounded bg-gray-100 px-2 py-0.5 text-[11px] font-medium text-gray-700">
                              {sub}
                            </span>
                          ))}
                        </div>
                      </div>
                      <div>
                        <p className="text-[11px] font-bold uppercase tracking-wider text-gray-400 mb-1">
                          {isHindi ? "प्रवेश परीक्षाएँ" : "Entrance Exams"}
                        </p>
                        <div className="flex flex-wrap gap-1">
                          {item.keyEntranceExams.slice(0, 3).map((exam, idx) => (
                            <span key={idx} className="rounded bg-blue-50 px-2 py-0.5 text-[11px] font-semibold text-blue-700">
                              {exam}
                            </span>
                          ))}
                        </div>
                      </div>
                    </CardContent>
                    <CardFooter className="pt-2 border-t border-gray-100 flex items-center justify-between text-xs text-emerald-600 font-semibold group-hover:text-emerald-700">
                      <span>{isHindi ? "पूर्ण विवरण देखें" : "View Full Details"}</span>
                      <ChevronRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                    </CardFooter>
                  </Card>
                ))}
              </div>
            </div>
          )}

          {/* Pathway Detail Dialog Modal */}
          <Dialog open={!!activeItem} onOpenChange={(open) => !open && setActiveItem(null)}>
            <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
              {activeItem && (
                <>
                  <DialogHeader className="border-b pb-4">
                    <div className="flex items-center gap-2 mb-1">
                      <Badge className="bg-emerald-600 text-white text-xs">{activeItem.badge}</Badge>
                      <span className="text-xs font-semibold text-gray-500">
                        {isHindi ? activeItem.durationHi : activeItem.duration}
                      </span>
                    </div>
                    <DialogTitle className="text-xl sm:text-2xl font-bold text-gray-900">
                      {isHindi ? activeItem.nameHi : activeItem.name}
                    </DialogTitle>
                    <DialogDescription className="text-sm text-gray-600 mt-1">
                      {isHindi ? activeItem.shortDescHi : activeItem.shortDesc}
                    </DialogDescription>
                  </DialogHeader>

                  <div className="space-y-5 py-4 text-sm">
                    {/* Eligibility & Summary */}
                    <div className="p-3.5 bg-emerald-50 rounded-xl border border-emerald-200">
                      <h4 className="text-xs font-bold text-emerald-900 uppercase tracking-wider mb-1">
                        {isHindi ? "योग्यता एवं विवरण" : "Eligibility & Scope"}
                      </h4>
                      <p className="text-xs text-emerald-800 leading-relaxed">
                        {isHindi ? activeItem.eligibilityHi : activeItem.eligibility}
                      </p>
                    </div>

                    {/* Key Entrance Exams */}
                    {activeItem.keyEntranceExams.length > 0 && (
                      <div>
                        <h4 className="text-xs font-bold uppercase tracking-wider text-gray-500 mb-2 flex items-center gap-1.5">
                          <Target className="h-4 w-4 text-edu-blue" />
                          {isHindi ? "महत्वपूर्ण प्रवेश परीक्षाएँ" : "Key Entrance Examinations"}
                        </h4>
                        <div className="flex flex-wrap gap-2">
                          {activeItem.keyEntranceExams.map((exam, i) => (
                            <span key={i} className="px-2.5 py-1 rounded-md bg-blue-50 border border-blue-200 text-xs font-bold text-blue-700">
                              {exam}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Higher Education Degrees */}
                    {activeItem.higherEducationDegrees.length > 0 && (
                      <div>
                        <h4 className="text-xs font-bold uppercase tracking-wider text-gray-500 mb-2 flex items-center gap-1.5">
                          <GraduationCap className="h-4 w-4 text-purple-600" />
                          {isHindi ? "उच्च शिक्षा डिग्री व डिप्लोमा" : "Higher Education Degrees & Specializations"}
                        </h4>
                        <div className="flex flex-wrap gap-2">
                          {(isHindi ? activeItem.higherEducationDegreesHi : activeItem.higherEducationDegrees).map((deg, i) => (
                            <span key={i} className="px-2.5 py-1 rounded-md bg-purple-50 border border-purple-200 text-xs font-semibold text-purple-700">
                              {deg}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Career Roles / Jobs */}
                    <div>
                      <h4 className="text-xs font-bold uppercase tracking-wider text-gray-500 mb-2 flex items-center gap-1.5">
                        <Briefcase className="h-4 w-4 text-emerald-600" />
                        {isHindi ? "उपलब्ध करियर पद व नौकरियाँ" : "Available Career Roles & Opportunities"}
                      </h4>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {(isHindi ? activeItem.careerRolesHi : activeItem.careerRoles).map((role, i) => (
                          <div key={i} className="flex items-center gap-2 p-2 rounded-lg bg-gray-50 border border-gray-100 text-xs font-medium text-gray-800">
                            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                            {role}
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </>
              )}
            </DialogContent>
          </Dialog>
        </div>
      </main>

      <Footer />
    </div>
  );
};

export default CareerRoadmapPage;
