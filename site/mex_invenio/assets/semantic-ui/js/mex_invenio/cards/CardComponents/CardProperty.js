import React from "react";

export const CardProperty = ({
  children,
  className,
  label,
  missing = false,
}) => {
  const classes = [
    "card-props-p",
    !label && "forced-vertical",
    missing && "hidden_when_missing",
    className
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
  className,
  children,
}) => {
  const classes = [
    "card-prop-value",
    className
  ].filter(Boolean).join(" ");

  return (
    <div className={classes}>
      {children}
    </div>
  );
};
