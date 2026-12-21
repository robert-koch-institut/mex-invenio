import React, { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";

export const CopyEmailButton = ({ email }) => {
  const { t } = useTranslation();
  const [copied, setCopied] = useState(false);
  const timeout = useRef(null);

  useEffect(() => {
    return () => clearTimeout(timeout.current);
  }, []);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(email);

      clearTimeout(timeout.current);
      setCopied(true);

      timeout.current = setTimeout(() => {
        setCopied(false);
      }, 2000);
    } catch (error) {
      console.error("Copy failed", error);
    }
  };

  return (
    <span className="click-to-copy">
      <button
        type="button"
        onClick={copy}
        aria-label={t("Copy email address")}
        title={t("Copy email address")}
      >
        <img
          className="ui image icon"
          src="/static/icons/copy.svg"
          alt=""
        />
      </button>

      <span
        className="copied-msg"
        role="status"
        aria-live="polite"
      >
        {copied ? t("Copied!") : ""}
      </span>
    </span>
  );
};
