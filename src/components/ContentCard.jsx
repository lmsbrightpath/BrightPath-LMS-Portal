import { ArrowUpRight, BookOpen, CirclePlay, Target } from "lucide-react";
import { handleLocalImageError } from "../utils/mediaHelpers";
import { formatBookGrade } from "../utils/gradeOptions";

const cardType = {
  book: { fallbackTitle: "Textbook", icon: BookOpen, defaultAction: "Read PDF" },
  lecture: { fallbackTitle: "Video lesson", icon: CirclePlay, defaultAction: "Watch lecture" },
  quiz: { fallbackTitle: "Practice quiz", icon: Target, defaultAction: "Start quiz" }
};

export default function ContentCard({
  type, title, subject, grade, imageUrl, subtitle, metaBadge, actionLabel, onAction
}) {
  const definition = cardType[type] || cardType.book;
  const Icon = definition.icon;
  return (
    <article className={`content-card content-card-${type}`} data-card-type={type}>
      <div className="content-card-media">
        <img src={imageUrl || "/assets/default-cover.svg"} alt="" onError={handleLocalImageError} loading="lazy" />
        <span className="content-card-grade">{type === "book" ? formatBookGrade(grade) : `Grade ${grade}`}</span>
        {metaBadge && <span className="content-card-meta-badge">{metaBadge}</span>}
        <span className="content-card-media-icon"><Icon size={20} /></span>
      </div>
      <div className="content-card-body">
        <div className="content-card-subject">{subject || definition.fallbackTitle}</div>
        <h3 title={title}>{title || definition.fallbackTitle}</h3>
        {subtitle && <p className="content-card-subtitle">{subtitle}</p>}
        <button className="content-card-action" onClick={onAction} type="button" disabled={!onAction}>
          <span><Icon size={15} />{actionLabel || definition.defaultAction}</span><ArrowUpRight size={15} />
        </button>
      </div>
    </article>
  );
}
