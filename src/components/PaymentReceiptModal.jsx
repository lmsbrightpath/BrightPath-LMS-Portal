import { useEffect, useState } from "react";
import { LoaderCircle, X } from "lucide-react";
import { getPaymentProofBlob } from "../lib/data";

export default function PaymentReceiptModal({ payment, onClose }) {
  const [preview, setPreview] = useState({ url: "", loading: true, error: "" });

  useEffect(() => {
    let active = true;
    let objectUrl = "";
    setPreview({ url: "", loading: true, error: "" });

    getPaymentProofBlob(
      payment.userId,
      payment.proofId,
      payment.proofProvider,
      payment.proofUrl || ""
    )
      .then((blob) => {
        objectUrl = URL.createObjectURL(blob);
        if (active) setPreview({ url: objectUrl, loading: false, error: "" });
        else URL.revokeObjectURL(objectUrl);
      })
      .catch((error) => {
        console.error("Could not load payment receipt.", error);
        if (active) {
          setPreview({
            url: "",
            loading: false,
            error: "The receipt could not be loaded. Check your connection and account permissions, then try again."
          });
        }
      });

    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [payment.userId, payment.proofId, payment.proofProvider, payment.proofUrl]);

  return (
    <div className="modal-backdrop receipt-modal-backdrop" onMouseDown={onClose}>
      <section
        className="receipt-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="receipt-modal-title"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <header className="modal-header">
          <div>
            <span className="eyebrow">PAYMENT PROOF</span>
            <h2 id="receipt-modal-title">Uploaded receipt</h2>
          </div>
          <button
            type="button"
            className="icon-button"
            onClick={onClose}
            aria-label="Close receipt preview"
          >
            <X size={18} />
          </button>
        </header>
        <div className="receipt-modal-body">
          {preview.loading ? (
            <div className="table-loading">
              <LoaderCircle className="spin" /> Loading receipt…
            </div>
          ) : preview.error ? (
            <div className="account-load-error">{preview.error}</div>
          ) : (
            <img
              src={preview.url}
              alt={`Payment receipt for ${payment.userName || "student"}`}
            />
          )}
        </div>
      </section>
    </div>
  );
}
