import React from "react";
import { CardProperties } from "./CardProperties";

export const CardSection = ({
  children,
  title,
  TitleTag = "h4",
  missing = false,
  className,
}) => {
  const classes = [
    missing && "hidden_when_missing",
    className,
  ].filter(Boolean).join(" ");

  return (
    <div className={classes}>
      {title && <TitleTag>{title}</TitleTag>}

      <CardProperties>
        {children}
      </CardProperties>
    </div>
  );
};
