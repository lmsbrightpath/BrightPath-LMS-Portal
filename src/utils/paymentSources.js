export const paymentSourceGroups = [
  {
    label: "Wallets and digital payments",
    options: [
      { id: "easypaisa", label: "EasyPaisa" },
      { id: "jazzcash", label: "JazzCash" },
      { id: "nayapay", label: "NayaPay" },
      { id: "raast", label: "Raast" },
      { id: "sadapay", label: "SadaPay" },
      { id: "upaisa", label: "UPaisa" },
      { id: "zindigi", label: "Zindigi" }
    ]
  },
  {
    label: "Banks",
    options: [
      { id: "abl", label: "Allied Bank" },
      { id: "albaraka", label: "Al Baraka Bank" },
      { id: "alfalah", label: "Bank Alfalah" },
      { id: "alhabib", label: "Bank AL Habib" },
      { id: "bankislami", label: "BankIslami" },
      { id: "bankkhyber", label: "Bank of Khyber" },
      { id: "bankpunjab", label: "Bank of Punjab" },
      { id: "bankmakramah", label: "Bank Makramah" },
      { id: "dubaiislamic", label: "Dubai Islamic Bank" },
      { id: "faysal", label: "Faysal Bank" },
      { id: "hbl", label: "HBL" },
      { id: "hmb", label: "Habib Metropolitan Bank" },
      { id: "icbc", label: "ICBC Pakistan" },
      { id: "jsbank", label: "JS Bank" },
      { id: "mcb", label: "MCB Bank" },
      { id: "mcbislamic", label: "MCB Islamic Bank" },
      { id: "meezan", label: "Meezan Bank" },
      { id: "nbp", label: "National Bank of Pakistan" },
      { id: "sindhbank", label: "Sindh Bank" },
      { id: "soneri", label: "Soneri Bank" },
      { id: "standardchartered", label: "Standard Chartered Pakistan" },
      { id: "ubl", label: "UBL" },
      { id: "ztbl", label: "ZTBL" }
    ]
  },
  {
    label: "Other",
    options: [{ id: "other", label: "Other bank or wallet" }]
  }
];

const paymentSourceLabels = new Map(
  paymentSourceGroups.flatMap((group) => group.options.map(({ id, label }) => [id, label]))
);

export function formatPaymentSource(source, otherName = "") {
  const normalizedSource = typeof source === "string" ? source.trim().toLowerCase() : "";
  const trimmedOther = typeof otherName === "string" ? otherName.trim() : "";

  if (normalizedSource === "other") {
    return trimmedOther ? `Other: ${trimmedOther}` : "Other bank or wallet";
  }

  return paymentSourceLabels.get(normalizedSource) || "Not recorded";
}
