import { Download } from "lucide-react";
import { formatBookGrade } from "../utils/gradeOptions";
import { getDriveDownloadUrl, handleLocalImageError } from "../utils/mediaHelpers";

export default function TextbookCard({ book }) {
  const title = book.title || `${book.subject} textbook`;
  const downloadUrl = typeof book.bookDownloadUrl === "string" && book.bookDownloadUrl.trim()
    ? book.bookDownloadUrl
    : getDriveDownloadUrl(book.bookUrl);
  const gradeLabel = book.grade === "ECE" ? "ECE / KACHI" : formatBookGrade(book.grade);

  return (
    <div className="textbook-item">
      <article className="textbook-card">
        <div className="textbook-cover">
          <img
            src={book.coverUrl || "/assets/default-cover.svg"}
            alt={`${title} cover`}
            onError={handleLocalImageError}
            loading="lazy"
          />
        </div>
        <div className="textbook-card-info">
          <h3 title={title}>{title}</h3>
          <span>{gradeLabel}</span>
        </div>
      </article>
      {downloadUrl
        ? <a className="textbook-download-button" href={downloadUrl} target="_blank" rel="noopener noreferrer" download><Download size={15} /> Download book</a>
        : <button className="textbook-download-button" type="button" disabled><Download size={15} /> Download unavailable</button>}
    </div>
  );
}
