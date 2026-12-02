// Wraps the ported Counselling-Tutor screens: original theme (scoped to .ct-theme),
// the original language context (synced with ShikshaSarthi), and for student screens
// the student session the original pages read from localStorage("student_session").
import React, { useEffect, useState } from "react";
import { Navigate } from "react-router-dom";
import { LanguageProvider } from "@/counselling/lib/context/LanguageContext";
import { ctFetch } from "@/counselling/lib/api";
import Footer from "@/components/Footer";
import "@/counselling/counselling-theme.css";

export function CounsellingShell({ children }: { children: React.ReactNode }) {
  return (
    <LanguageProvider>
      <div className="ct-theme glass-page-bg min-h-screen flex flex-col">
        <div className="flex-1">{children}</div>
        <Footer />
      </div>
    </LanguageProvider>
  );
}

/** Loads the signed-in ShikshaSarthi student as the original "student_session". */
export function StudentSessionGate({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<"loading" | "ready" | "denied">("loading");

  useEffect(() => {
    let cancelled = false;
    ctFetch("/student/me")
      .then(async (res) => {
        if (!res.ok) throw new Error(String(res.status));
        const { student } = await res.json();
        localStorage.setItem("student_session", JSON.stringify(student));
        if (!cancelled) setState("ready");
      })
      .catch(() => {
        localStorage.removeItem("student_session");
        if (!cancelled) setState("denied");
      });
    return () => {
      cancelled = true;
    };
  }, []);

  if (state === "denied") return <Navigate to="/login" replace />;
  if (state === "loading") return <div className="min-h-screen" />;
  return <>{children}</>;
}
