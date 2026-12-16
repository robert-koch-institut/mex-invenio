import React from "react";

export const CardProperty = ({
  children,
  label,
  missing = false,
}) => {
  const classes = [
    "card-props-p",
    !label && "forced-vertical",
    missing && "hidden_when_missing",
  ].filter(Boolean).join(" ");

  return (
    <div className={classes}>
      {label && (
        <p className="card-prop-label" title={label}>
          {label}
        </p>
      )}
      {children}
    </div>
  );
};

export const CardValue = ({
  children,
}) => {
  return (
    <div className="card-prop-value">
      {children}
    </div>
  );
};
