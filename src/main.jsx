import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { Toaster } from "react-hot-toast";
import App from "./App";
import { AuthProvider } from "./context/AuthContext";
import LoadingActivityOverlay from "./components/LoadingActivityOverlay";
import "./index.css";

if (localStorage.getItem("brightpath-theme") === "dark") document.documentElement.classList.add("dark");

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <AuthProvider>
        <App />
        <LoadingActivityOverlay />
        <Toaster
          position="top-center"
          reverseOrder={false}
          gutter={10}
          toastOptions={{
            duration: 4000,
            className: "stbb-toast",
            success: {
              className: "stbb-toast stbb-toast-success",
              iconTheme: { primary: "#087653", secondary: "#eaf5ee" }
            },
            error: {
              className: "stbb-toast stbb-toast-error",
              iconTheme: { primary: "#c24138", secondary: "#fff1ef" }
            },
            loading: { className: "stbb-toast stbb-toast-loading" }
          }}
        />
      </AuthProvider>
    </BrowserRouter>
  </React.StrictMode>
);
