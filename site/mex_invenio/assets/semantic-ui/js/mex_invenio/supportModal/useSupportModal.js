import { useContext } from 'react';
import { SupportRecordContext } from "./SupportRecordContext";

export const useSupportModal = () => {
  const context = useContext(SupportRecordContext);
  if (!context) throw new Error("useSupportModal must be used inside SupportRecordProvider");
  return context;
};
