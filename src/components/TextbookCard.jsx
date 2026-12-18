import { Download, Eye } from "lucide-react";
import { formatBookGrade } from "../utils/gradeOptions";
import { getCloudinaryPdfDownloadUrl, getDriveDownloadUrl, handleLocalImageError } from "../utils/mediaHelpers";

export default function TextbookCard({ book }) {
  const title = book.title || `${book.subject} textbook`;
  const downloadUrl = typeof book.bookDownloadUrl === "string" && book.bookDownloadUrl.trim()
    ? book.bookDownloadUrl
    : getDriveDownloadUrl(book.bookUrl) || getCloudinaryPdfDownloadUrl(book.bookUrl);
  const viewUrl = typeof book.bookUrl === "string" ? book.bookUrl.trim() : "";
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
      <div className="textbook-actions">
        {viewUrl
          ? <a className="textbook-action-button textbook-view-button" href={viewUrl} target="_blank" rel="noopener noreferrer"><Eye size={15} /> View PDF</a>
          : <button className="textbook-action-button textbook-view-button" type="button" disabled><Eye size={15} /> View unavailable</button>}
        {downloadUrl
          ? <a className="textbook-action-button textbook-download-button" href={downloadUrl} rel="noopener noreferrer"><Download size={15} /> Download book</a>
          : <button className="textbook-action-button textbook-download-button" type="button" disabled><Download size={15} /> Download unavailable</button>}
      </div>
    </div>
  );
}
