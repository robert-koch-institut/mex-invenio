import React, { useState, useEffect, useRef } from "react";
import ReactDOM from "react-dom";

import { QueryClientProvider } from "@tanstack/react-query";
import { queryClient } from "./api";

import { SupportRecordData } from "./SupportRecordData";
import I18nWrapper from './I18nWrapper';

// FIXME we are mounting the cards here TEMPORARILY
import { mountCards } from "./cards";


// FIXME we are mounting the cards here TEMPORARILY
mountCards();

const SupportRecordRoot = () => {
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

const supportRecordDiv = document.getElementById("support-record");

if (supportRecordDiv) {
  ReactDOM.render(
    <QueryClientProvider client={queryClient}>
      <I18nWrapper>
        <SupportRecordRoot />
      </I18nWrapper>
    </QueryClientProvider>,
    supportRecordDiv
  );
}
