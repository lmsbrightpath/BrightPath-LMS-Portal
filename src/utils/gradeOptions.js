export const gradeOptions = Array.from({ length: 10 }, (_, index) => index + 1);

function ordinalGradeLabel(grade) {
  const suffix = grade % 100 >= 11 && grade % 100 <= 13
    ? "th"
    : ({ 1: "st", 2: "nd", 3: "rd" }[grade % 10] || "th");
  return `${grade}${suffix}`;
}

export const bookGradeOptions = [
  { value: "ECE", label: "ECE", tabLabel: "ECE" },
  ...gradeOptions.map((grade) => ({
    value: grade,
    label: `Grade ${grade}`,
    tabLabel: ordinalGradeLabel(grade)
  }))
];

export function formatBookGrade(grade) {
  return grade === "ECE" ? "ECE" : `Grade ${grade || "—"}`;
}
