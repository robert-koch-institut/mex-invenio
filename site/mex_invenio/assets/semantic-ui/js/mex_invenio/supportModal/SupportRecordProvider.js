import React, { useCallback, useMemo, useRef, useState } from "react";

import { SupportRecordData } from "./SupportRecordData";
import { SupportRecordContext } from "./SupportRecordContext";

export const SupportRecordProvider = ({ children }) => {
  // Records opened in the modal, last one is on screen. Empty means closed.
  const [history, setHistory] = useState([]);

  // Return focus to the trigger element on close
  const returnFocusRef = useRef(null);

  // Stable, so every DisplayValue doesn't re-render when the modal changes
  const openSupportRecord = useCallback((mexId, title) => {
    // If we haven't stored the returnFocusRef then we're opening from the landing page, store it
    if (!returnFocusRef.current) returnFocusRef.current = document.activeElement;
    setHistory(previous => [...previous, { mexId, title }]);
  }, []);

  const closeModal = () => {
    setHistory([]);
    returnFocusRef.current?.focus?.();
    returnFocusRef.current = null;
  };

  const goBack = () => {
    if (history.length <= 1) {
      closeModal();
      return;
    }
    setHistory(previous => previous.slice(0, -1));
  };

  const value = useMemo(() => ({
    openModal: openSupportRecord,
    closeModal,
    goBack,
    current: history[history.length - 1] ?? null,
    previous: history[history.length - 2] ?? null,
  }), [openSupportRecord, closeModal, goBack, history]);


  return (
    <SupportRecordContext.Provider value={value}>
      {children}
      {value.current && <SupportRecordData />}
    </SupportRecordContext.Provider>
  );
};
