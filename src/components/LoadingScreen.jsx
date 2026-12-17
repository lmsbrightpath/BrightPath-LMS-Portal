export default function LoadingScreen({ message = "Getting your learning space ready", active = true, overlay = false }) {
  const Container = overlay ? "div" : "main";
  const className = overlay
    ? `page-loading transfer-loader-overlay ${active ? "is-active" : ""}`
    : "page-loading";

  return (
    <Container className={className} role="status" aria-live="polite" aria-hidden={overlay ? !active : undefined}>
      <div className="loader-stage" aria-hidden="true">
        <div className="loader-ring" />
        <div className="logo-circle">
          <img className="page-loading-logo" src="/assets/logo.png" alt="BrightPath LMS" />
        </div>
      </div>
      <p className="loader-text">{message}<span className="loading-dots" aria-hidden="true" /></p>
    </Container>
  );
}
