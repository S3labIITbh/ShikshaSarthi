// Regenerates backend/data/counsellingKey.json from the frontend counselling data
// (src/data/counselling/*.ts), so server-side grading and analytics labels use the
// exact same questions the student pages show. Run after editing those files:
//   node backend/scripts/build_counselling_key.mjs
import { build } from "esbuild";
import { writeFileSync } from "fs";
import { fileURLToPath, pathToFileURL } from "url";
import path from "path";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const tmp = path.join(root, "backend/data/.counselling-bundle.mjs");
await build({
  stdin: {
    contents: `export { assessmentQuestions } from "./src/data/counselling/assessment";
               export { questionnaireQuestions } from "./src/data/counselling/questionnaire";
               export { teacherFeedbackQuestions } from "./src/data/counselling/teacher-feedback";`,
    resolveDir: root, loader: "ts",
  },
  bundle: true, format: "esm", platform: "node", outfile: tmp, logLevel: "error",
});
const { assessmentQuestions, questionnaireQuestions, teacherFeedbackQuestions } = await import(pathToFileURL(tmp).href + `?t=${Date.now()}`);
(await import("fs")).unlinkSync(tmp);

const key = {
  assessment: assessmentQuestions.map((q) => ({ id: q.id, correctAnswer: q.correctAnswer, correctAnswerHi: q.correctAnswerHi })),
  questionnaire: Object.fromEntries(
    questionnaireQuestions.map((q) => [q.id, Object.fromEntries((q.options || []).map((o) => [o.value, { label: o.label, labelHi: o.labelHi }]))])
  ),
  teacherRatings: Object.fromEntries(
    teacherFeedbackQuestions.filter((q) => q.type === "rating").map((q) => [q.id, { label: q.question, labelHi: q.questionHi || "" }])
  ),
};
writeFileSync(path.join(root, "backend/data/counsellingKey.json"), JSON.stringify(key, null, 2) + "\n");
console.log(`Wrote ${key.assessment.length} assessment answers, ${Object.keys(key.questionnaire).length} questionnaire questions`);
