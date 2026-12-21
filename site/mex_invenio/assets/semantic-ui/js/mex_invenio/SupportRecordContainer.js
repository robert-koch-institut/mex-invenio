import React, { useState, useEffect, useRef } from "react";
import { SupportRecordData } from "./SupportRecordData";

export const SupportRecordRoot = () => {
  const initialId =
    document.getElementById("support-record")?.dataset.recordId || null;

  // Return focus to the trigger element on close
  const returnFocusRef = useRef(null);

  const [recordId, setRecordId] = useState(initialId);
  const [recordTitle, setRecordTitle] = useState("");
  const [open, setOpen] = useState(false);

  const historyStack = useRef([]);

  useEffect(() => {
    const handler = (event) => {
      const { mex_id, combined_title } = event.detail;

      if (!open) returnFocusRef.current = document.activeElement;

      if (open && recordId) {
        historyStack.current.push({
          recordId,
          recordTitle,
        });
      }

      setRecordId(mex_id);
      setRecordTitle(combined_title);
      setOpen(true);
    };

    window.addEventListener("supportRecord:update", handler);
    return () => window.removeEventListener("supportRecord:update", handler);
  }, [open, recordId, recordTitle]);

  const closeModal = () => {
    setOpen(false);
    historyStack.current = [];
    returnFocusRef.current?.focus?.();
    returnFocusRef.current = null;
  };

  const goBack = () => {
    const prev = historyStack.current.pop();
    if (!prev) {
      closeModal();
      return;
    }
    setRecordId(prev.recordId);
    setRecordTitle(prev.recordTitle);
    setOpen(true);
  };

  // Title of the modal you would return to
  const previousTitle =
    historyStack.current.length > 0
      ? historyStack.current[historyStack.current.length - 1].recordTitle
      : null;

  return (
    open && (
      <SupportRecordData
        mexId={recordId}
        title={recordTitle}
        closeModalFn={closeModal}
        goBackFn={goBack}
        previousTitle={previousTitle}    // <-- pass it down
      />
    )
  );
};
