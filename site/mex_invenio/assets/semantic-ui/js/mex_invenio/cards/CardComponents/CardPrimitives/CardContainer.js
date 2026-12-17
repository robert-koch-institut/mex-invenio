import React from "react";
import { CardPlaceholder } from "./CardPlaceholder";
import { CardProperties } from "./CardProperties";

export const CardContainer = ({
  children,
  className,
  empty, // Pass node directly IF empty, otherwise undefined... bit crude but it'll do.
  error,
  footer,
  iconSrc,
  loading = false,
  missing = false,
  title,
  TitleTag = "h3",
  wrapProperties = true // Allows for turning off of card-props (for, say, grouped cards
}) => {
  const classes = [
    "card",
    missing && "hidden_when_missing",
    className,
  ].filter(Boolean).join(" ");

  // Handle error and loading in central place
  const renderCardContent = () => {
    if (loading) {
      return (
        <CardProperties>
          {/* Might we want to override this? */}
          <CardPlaceholder />
        </CardProperties>
      )
    }

    if (error) {
      return (
        <CardProperties>
          <p>
            {String(error)}
          </p>
        </CardProperties>
      )
    }

    if (empty !== undefined) {
      return (
        <CardProperties>
          {empty}
        </CardProperties>
      )
    }

    if (wrapProperties) {
      return (
        <CardProperties>
          {children}
        </CardProperties>
      )
    }

    return children
  };

  return (
    <div className={classes}>
      <TitleTag>
        {iconSrc && (
          <img
            className="ui image icon"
            src={iconSrc}
            alt=""
          />
        )}
        {title}
      </TitleTag>

      {renderCardContent()}

      {footer}
    </div>
  );
};
