import React from "react";

export const CardProperty = ({
  children,
  className,
  label,
  labelClassName,
  LabelTag = "p",
  missing = false,
}) => {
  const classes = [
    "card-props-p",
    !label && "forced-vertical",
    missing && "hidden_when_missing",
    className
  ].filter(Boolean).join(" ");

  const labelClasses = [
    "card-prop-label",
    labelClassName,
  ].filter(Boolean).join(" ");

  return (
    <div className={classes}>
      {label && (
        <LabelTag className={labelClasses} title={label}>
          {label}
        </LabelTag>
      )}
      {children}
    </div>
  );
};
