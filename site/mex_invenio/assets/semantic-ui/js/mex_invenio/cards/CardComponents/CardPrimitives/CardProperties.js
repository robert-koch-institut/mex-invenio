import React from "react";

export const CardProperties = ({
  children,
  className,
}) => {
  const classes = [
    "card-props",
    className
  ].filter(Boolean).join(" ");

  return (
    <div className={classes}>
      {children}
    </div>
  );
};
