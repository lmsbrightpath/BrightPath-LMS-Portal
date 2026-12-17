import { useState } from "react";
import { ArrowRight, Eye, EyeOff, LoaderCircle, ShieldCheck } from "lucide-react";
import toast from "react-hot-toast";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { gradeOptions } from "../../lib/data";

const authErrorMessages = {
  "auth/invalid-credential": "Email or password is incorrect.",
  "auth/email-already-in-use": "An account already exists for this email.",
  "auth/weak-password": "Choose a password with at least six characters.",
  "auth/popup-closed-by-user": "The sign-in window was closed before finishing.",
  "auth/too-many-requests": "Too many attempts. Please wait a moment and try again."
};

function errorText(error) {
  return authErrorMessages[error.code] || error.message || "Unable to complete sign in.";
}

export default function AuthPage() {
  const { firebaseConfigured, login, signup, loginWithGoogle, resetPassword } = useAuth();
  const navigate = useNavigate();
  const [signupMode, setSignupMode] = useState(false);
  const [resetMode, setResetMode] = useState(false);
  const [busy, setBusy] = useState(false);
  const [googleBusy, setGoogleBusy] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [grade, setGrade] = useState(1);

  const submit = async (event) => {
    event.preventDefault();
    if (!firebaseConfigured) {
      toast.error("Add your Firebase Web app settings to src/firebase/config.js.");
      return;
    }

    setBusy(true);
    try {
      if (resetMode) {
        await resetPassword(email);
        toast.success("Password reset instructions have been sent to your email.");
        setResetMode(false);
        return;
      }

      if (signupMode) {
        await signup({ name: name.trim(), email: email.trim(), password, grade });
        toast.success("Your learning account is ready!");
        navigate("/student/dashboard", { replace: true });
        return;
      }

      const profile = await login(email.trim(), password);
      toast.success("Welcome back!");
      navigate(profile.role === "admin" ? "/admin" : "/student/dashboard", { replace: true });
    } catch (error) {
      toast.error(errorText(error));
    } finally {
      setBusy(false);
    }
  };

  const signInWithGoogle = async () => {
    if (!firebaseConfigured) {
      toast.error("Add your Firebase Web app settings to src/firebase/config.js.");
      return;
    }

    setGoogleBusy(true);
    try {
      await loginWithGoogle(grade);
      toast.success("Welcome to BrightPath LMS!");
      navigate("/", { replace: true });
    } catch (error) {
      toast.error(errorText(error));
    } finally {
      setGoogleBusy(false);
    }
  };

  return (
    <>
      <div className={`auth-page ${!signupMode && !resetMode ? "auth-page-signin" : ""}`}>
      <section className="auth-story" aria-hidden="true">
        <img src="/assets/View.png" alt="" />
      </section>
      <section className="auth-form-side">
        <div className="auth-form-card">
          <header className="auth-card-header">
            <div className="auth-card-brand">
              <img src="/assets/logo1.png" alt="BrightPath LMS" />
            </div>
            <h1>BRIGHTPATH LMS</h1>
            <h2>LEARNING MANAGEMENT SYSTEM</h2>
            <p>{resetMode ? "PASSWORD RESET" : signupMode ? "CREATE YOUR ACCOUNT" : "STUDENT & ADMIN PORTAL"}</p>
          </header>
          <div className="auth-form-wrap">
            {!firebaseConfigured && (
              <div className="config-notice">
                <ShieldCheck size={15} />
                <span>Connect Firebase in <code>src/firebase/config.js</code> to enable account access.</span>
              </div>
            )}

            <form className="auth-form" onSubmit={submit}>
              {signupMode && !resetMode && (
                <>
                  <label>
                    <span className="auth-field-label">Full name</span>
                    <input required autoComplete="name" value={name} onChange={(event) => setName(event.target.value)} placeholder="Your name" />
                  </label>
                  <label>
                    <span className="auth-field-label">Grade</span>
                    <select value={grade} onChange={(event) => setGrade(Number(event.target.value))}>
                      {gradeOptions.map((option) => <option value={option} key={option}>Grade {option}</option>)}
                    </select>
                  </label>
                </>
              )}
              <label>
                <span className="auth-field-label">Email address</span>
                <input required type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com" />
              </label>
              {!resetMode && (
                <label>
                  <span className="auth-field-label">Password</span>
                  <span className="password-wrap">
                    <input required minLength={6} type={showPassword ? "text" : "password"} autoComplete={signupMode ? "new-password" : "current-password"} value={password} onChange={(event) => setPassword(event.target.value)} placeholder="Enter your password" />
                    <button type="button" aria-label={showPassword ? "Hide password" : "Show password"} onClick={() => setShowPassword((visible) => !visible)}>
                      {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                    </button>
                  </span>
                </label>
              )}
              {!signupMode && !resetMode && (
                <button className="forgot-link" type="button" onClick={() => setResetMode(true)}>Forgot password?</button>
              )}
              <button className="button-primary auth-submit" type="submit" disabled={busy || googleBusy}>
                {busy ? <><LoaderCircle className="spin" size={16} /> Please wait...</> : resetMode ? "Send reset link" : signupMode ? "Create account" : "Sign in"}
                {!busy && <ArrowRight size={16} />}
              </button>
            </form>

            {!signupMode && !resetMode && (
              <button className="google-button" type="button" onClick={signInWithGoogle} disabled={busy || googleBusy}>
                {googleBusy ? <LoaderCircle className="spin" size={16} /> : (
                  <svg className="google-logo" viewBox="0 0 18 18" aria-hidden="true">
                    <path fill="#4285F4" d="M17.64 9.2c0-.64-.06-1.26-.16-1.84H9v3.48h4.84a4.14 4.14 0 0 1-1.8 2.72v2.26h2.92c1.71-1.57 2.68-3.88 2.68-6.62z"/>
                    <path fill="#34A853" d="M9 18c2.43 0 4.47-.8 5.96-2.18l-2.92-2.26c-.8.54-1.84.86-3.04.86-2.34 0-4.33-1.58-5.04-3.71H.96v2.33A9 9 0 0 0 9 18z"/>
                    <path fill="#FBBC05" d="M3.96 10.71A5.41 5.41 0 0 1 3.68 9c0-.59.1-1.16.28-1.71V4.96H.96A9 9 0 0 0 0 9c0 1.45.35 2.82.96 4.04l3-2.33z"/>
                    <path fill="#EA4335" d="M9 3.58c1.32 0 2.5.45 3.44 1.34l2.58-2.58A8.65 8.65 0 0 0 9 0 9 9 0 0 0 .96 4.96l3 2.33C4.67 5.16 6.66 3.58 9 3.58z"/>
                  </svg>
                )}
                Continue with Google
              </button>
            )}

            <p className="auth-switch">
              {resetMode ? "Remembered your password?" : signupMode ? "Already have an account?" : "New to BrightPath?"}
              <button type="button" onClick={() => { setResetMode(false); setSignupMode((enabled) => !enabled); }}>
                {resetMode ? "Sign in" : signupMode ? "Sign in" : "Create account"}
              </button>
            </p>
          </div>
        </div>
      </section>
      </div>
      <footer className="auth-footer">
        <span>© {new Date().getFullYear()} BrightPath LMS Portal. All rights reserved.</span>
        <span className="auth-footer-divider" aria-hidden="true">|</span>
        <span>Designed and Developed by Sandesh Khemani Suther</span>
      </footer>
    </>
  );
}
