import {
  addDoc, collection, deleteDoc, doc, getDoc, getDocs, query, serverTimestamp, setDoc,
  updateDoc, where, writeBatch
} from "firebase/firestore";
import { getBlob, ref } from "firebase/storage";
import { db, storage } from "../firebase/config";
import { getDrivePreviewUrl, getYouTubeEmbedUrl, getYouTubeThumbnailUrl } from "../utils/mediaHelpers";
import { withLoadingActivity } from "../utils/loadingActivity";
import { gradeOptions } from "../utils/gradeOptions";
import { uploadPaymentReceipt } from "../utils/cloudinaryUpload";

export { gradeOptions };
export const subjects = ["English", "Mathematics", "General Science", "General Knowledge", "Sindhi", "Urdu", "Islamiat", "Social Studies", "Pakistan Studies", "Physics", "Chemistry", "Biology", "Computer Science"];

export async function listRecords(collectionName, filters = []) {
  return withLoadingActivity("Downloading learning content...", async () => {
    const constraints = filters.map(([field, operator, value]) => where(field, operator, value));
    const snapshot = await getDocs(query(collection(db, collectionName), ...constraints));
    return snapshot.docs.map((entry) => ({ id: entry.id, ...entry.data() }));
  });
}

export async function getStudentProfile(userId) {
  return withLoadingActivity("Downloading student profile...", async () => {
    const snapshot = await getDoc(doc(db, "users", userId));
    return snapshot.exists() ? { id: snapshot.id, ...snapshot.data() } : null;
  });
}

export async function createPasswordResetRequest(email) {
  return withLoadingActivity("Sending your request...", async () => {
    const normalizedEmail = email.trim().toLowerCase();
    await setDoc(doc(db, "passwordResetRequests", normalizedEmail), {
      email: normalizedEmail,
      status: "pending",
      createdAt: serverTimestamp()
    });
  });
}

export async function resolvePasswordResetRequest(requestId, adminUid) {
  return withLoadingActivity("Saving request status...", async () => {
    await updateDoc(doc(db, "passwordResetRequests", requestId), {
      status: "resolved",
      resolvedAt: serverTimestamp(),
      resolvedBy: adminUid
    });
  });
}

export async function markPasswordResetEmailSent(requestId, adminUid) {
  return withLoadingActivity("Saving request status...", async () => {
    await updateDoc(doc(db, "passwordResetRequests", requestId), {
      status: "reset_sent",
      resetSentAt: serverTimestamp(),
      resolvedBy: adminUid
    });
  });
}

export async function saveRecord(collectionName, values, id) {
  return withLoadingActivity("Uploading your changes...", async () => {
    const { questions, ...fields } = values;
    const grade = collectionName === "books" && values.grade === "ECE" ? "ECE" : Number(values.grade);
    const payload = { ...fields, grade, updatedAt: serverTimestamp() };
    if (collectionName === "quizzes") {
      const quizRef = id ? doc(db, collectionName, id) : doc(collection(db, collectionName));
      const keyRef = doc(db, "quizAnswerKeys", quizRef.id);
      const batch = writeBatch(db);
      batch.set(quizRef, {
        ...payload,
        questions: (questions || []).map(({ question, options }) => ({ question, options })),
        ...(id ? {} : { createdAt: serverTimestamp() })
      }, { merge: true });
      batch.set(keyRef, { correctOptions: (questions || []).map((question) => Number(question.correctOption)) });
      await batch.commit();
      return quizRef.id;
    }
    if (id) await updateDoc(doc(db, collectionName, id), payload);
    else await addDoc(collection(db, collectionName), { ...payload, createdAt: serverTimestamp() });
  });
}

export async function removeRecord(collectionName, id) {
  return withLoadingActivity("Removing content...", async () => {
    if (collectionName === "quizzes") {
      const batch = writeBatch(db);
      batch.delete(doc(db, "quizzes", id));
      batch.delete(doc(db, "quizAnswerKeys", id));
      await batch.commit();
      return;
    }
    await deleteDoc(doc(db, collectionName, id));
  });
}

export async function removeSampleBooks() {
  return withLoadingActivity("Removing sample textbooks...", async () => {
    const snapshot = await getDocs(query(
      collection(db, "books"),
      where("isSampleLink", "==", true)
    ));
    for (let index = 0; index < snapshot.docs.length; index += 500) {
      const batch = writeBatch(db);
      snapshot.docs.slice(index, index + 500).forEach((book) => batch.delete(book.ref));
      await batch.commit();
    }
    return snapshot.size;
  });
}

export async function gradeQuiz(quizId, selectedAnswers, user) {
  return withLoadingActivity("Submitting your quiz...", async () => {
    const [quizSnapshot, keySnapshot] = await Promise.all([
      getDoc(doc(db, "quizzes", quizId)),
      getDoc(doc(db, "quizAnswerKeys", quizId))
    ]);
    if (!quizSnapshot.exists() || !keySnapshot.exists()) throw new Error("This quiz is no longer available.");
    const quiz = quizSnapshot.data();
    const correctOptions = keySnapshot.data().correctOptions;
    if (!Array.isArray(correctOptions) || correctOptions.length !== quiz.questions?.length ||
        selectedAnswers.length !== correctOptions.length) throw new Error("This quiz is not set up correctly.");
    const score = correctOptions.reduce((sum, option, index) => sum + (selectedAnswers[index] === option ? 1 : 0), 0);
    const percentage = Math.round(score / correctOptions.length * 100);
    await addDoc(collection(db, "quizResults"), {
      userId: user.uid,
      userName: user.name || "",
      quizId,
      quizTitle: quiz.title || "",
      grade: quiz.grade,
      subject: quiz.subject || "",
      score,
      total: correctOptions.length,
      percentage,
      selectedAnswers,
      createdAt: serverTimestamp()
    });
    return { score, total: correctOptions.length, percentage, correctOptions };
  });
}

export async function markLectureWatched(userId, lectureId) {
  return withLoadingActivity("Saving lesson progress...", async () => {
    await setDoc(doc(db, "lectureProgress", `${userId}_${lectureId}`), {
      userId, lectureId, watchedAt: serverTimestamp()
    });
  });
}

export async function getPaymentSettings() {
  return withLoadingActivity("Loading payment details...", async () => {
    const snapshot = await getDoc(doc(db, "paymentSettings", "main"));
    return snapshot.exists() ? { id: snapshot.id, ...snapshot.data() } : null;
  });
}

export async function savePaymentSettings(values, adminUid) {
  return withLoadingActivity("Saving payment details...", async () => {
    await setDoc(doc(db, "paymentSettings", "main"), {
      easypaisaNumber: values.easypaisaNumber.trim(),
      ublAccountNumber: values.ublAccountNumber.trim(),
      accountTitle: values.accountTitle.trim(),
      updatedAt: serverTimestamp(),
      updatedBy: adminUid
    });
  });
}

export async function submitPayment(values) {
  return withLoadingActivity("Submitting payment for review...", async () => {
    const file = values.proofFile;
    if (!file || !["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      throw new Error("Choose a JPG, PNG, or WebP payment receipt.");
    }
    if (file.size > 5 * 1024 * 1024) {
      throw new Error("Choose a payment receipt smaller than 5 MB.");
    }

    const paymentRef = doc(collection(db, "paymentSubmissions"));
    const uploadedReceipt = await uploadPaymentReceipt(file, paymentRef.id);

    try {
      await setDoc(paymentRef, {
        userId: values.userId,
        userName: (values.userName || "Student").trim(),
        grade: Number(values.grade ?? 1),
        paymentSource: values.paymentSource,
        paymentSourceOther:
          values.paymentSource === "other" ? (values.paymentSourceOther || "").trim() : "",
        amount: Number(values.amount),
        proofId: paymentRef.id,
        proofPublicId: uploadedReceipt.publicId,
        proofUrl: uploadedReceipt.url,
        proofProvider: "cloudinary",
        proofContentType: file.type,
        proofSize: file.size,
        status: "pending",
        createdAt: serverTimestamp()
      });
    } catch (firestoreError) {
      console.error("Firestore payment submission failed:", {
        code: firestoreError?.code,
        message: firestoreError?.message,
        error: firestoreError
      });

      if (firestoreError?.code === "permission-denied") {
        throw new Error(
          "Firestore rejected the payment record. Deploy the updated paymentSubmissions rules; the uploaded Cloudinary image may need manual cleanup."
        );
      }
      throw new Error(
        `The receipt uploaded to Cloudinary, but Firestore could not save the payment: ${firestoreError.message}. The uploaded image may need manual cleanup.`
      );
    }

    return {
      id: paymentRef.id,
      proofUrl: uploadedReceipt.url,
      proofPublicId: uploadedReceipt.publicId
    };
  });
}

export async function getPaymentProofBlob(userId, proofId, proofProvider, proofUrl = "") {
  return withLoadingActivity("Loading payment receipt...", async () => {
    let resolvedUrl = typeof proofUrl === "string" ? proofUrl.trim() : "";

    if (!resolvedUrl && proofId) {
      if (typeof proofId !== "string" || proofId.includes("/")) {
        throw new Error("This payment receipt reference is invalid.");
      }
      const submissionSnap = await getDoc(doc(db, "paymentSubmissions", proofId));
      if (submissionSnap.exists()) {
        const data = submissionSnap.data();
        resolvedUrl = typeof data?.proofUrl === "string" ? data.proofUrl.trim() : "";
        if (!proofProvider && data?.proofProvider) proofProvider = data.proofProvider;
      }
    }

    if (resolvedUrl) {
      let receiptUrl;
      try {
        receiptUrl = new URL(resolvedUrl);
      } catch {
        throw new Error("The payment receipt URL is invalid.");
      }

      const isCloudinaryUrl =
        receiptUrl.protocol === "https:" &&
        receiptUrl.hostname === "res.cloudinary.com" &&
        receiptUrl.pathname.includes("/image/upload/");
      if (proofProvider === "cloudinary" || isCloudinaryUrl) {
        if (!isCloudinaryUrl) {
          throw new Error("The payment receipt URL is not a valid Cloudinary image URL.");
        }
        const response = await fetch(receiptUrl);
        if (!response.ok) {
          throw new Error("Could not load payment receipt from Cloudinary.");
        }
        return response.blob();
      }
    }

    if (!proofId || proofId.includes("/") || !userId) {
      throw new Error("Receipt image URL is missing for this payment submission.");
    }
    return getBlob(ref(storage, `paymentProofs/${userId}/${proofId}`));
  });
}

export async function updatePaymentSubmissionStatus(submissionId, status, adminUid) {
  if (status !== "approved" && status !== "rejected") {
    throw new Error("Choose a valid payment review status.");
  }
  return withLoadingActivity("Updating payment review...", async () => {
    await updateDoc(doc(db, "paymentSubmissions", submissionId), {
      status,
      reviewedAt: serverTimestamp(),
      reviewedBy: adminUid
    });
  });
}

export async function getStudentStats(userId) {
  const [results, progress] = await Promise.all([
    listRecords("quizResults", [["userId", "==", userId]]),
    listRecords("lectureProgress", [["userId", "==", userId]])
  ]);
  return {
    quizzes: results.length,
    average: results.length ? Math.round(results.reduce((sum, item) => sum + Number(item.percentage || 0), 0) / results.length) : 0,
    lectures: progress.length
  };
}

export const youtubeEmbedUrl = getYouTubeEmbedUrl;
export const youtubeThumbnail = getYouTubeThumbnailUrl;
export const drivePreviewUrl = getDrivePreviewUrl;
