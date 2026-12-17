import { collection, doc, getDocs, serverTimestamp, writeBatch } from "firebase/firestore";
import { db } from "../firebase/config";

const demoVideoId = "M7lc1UVf-VE";
const demoCover = "/assets/books/textbook-cover.svg";

function sampleQuiz(grade) {
  const answer = grade + 1;
  return {
    grade,
    subject: "Mathematics",
    title: `Number skills · Grade ${grade}`,
    timeLimit: 5,
    questions: [{
      question: `What is ${grade} + 1?`,
      options: [String(answer), String(answer + 1), String(Math.max(0, grade - 1)), String(answer + 2)]
    }]
  };
}

export async function seedInitialBrightPathData() {
  const collections = ["books", "lectures", "quizzes"];
  const existing = await Promise.all(collections.map((name) => getDocs(collection(db, name))));
  const existingCounts = Object.fromEntries(collections.map((name, index) => [name, existing[index].size]));
  if (Object.values(existingCounts).some((count) => count > 0)) {
    return { seeded: false, existingCounts };
  }

  const batch = writeBatch(db);
  for (let grade = 1; grade <= 10; grade += 1) {
    const lectureId = `grade-${grade}-sample-lesson`;
    batch.set(doc(db, "lectures", lectureId), {
      grade,
      subject: "Mathematics",
      title: `A quick introduction to number patterns · Grade ${grade}`,
      youtubeUrl: `https://www.youtube.com/watch?v=${demoVideoId}`,
      thumbnailUrl: demoCover,
      duration: "Sample lesson",
      notes: "Sample lesson record. Replace it with a curriculum-aligned BrightPath video and notes.",
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    });

    const quizId = `grade-${grade}-sample-number-skills`;
    const quiz = sampleQuiz(grade);
    batch.set(doc(db, "quizzes", quizId), {
      ...quiz,
      questions: quiz.questions.map(({ question, options }) => ({ question, options })),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    });
    batch.set(doc(db, "quizAnswerKeys", quizId), { correctOptions: [0] });
  }

  await batch.commit();
  return { seeded: true, lectureCount: 10, quizCount: 10 };
}
