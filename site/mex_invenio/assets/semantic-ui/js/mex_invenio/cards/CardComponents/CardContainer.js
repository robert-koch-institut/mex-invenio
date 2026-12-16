import React, { useCallback } from "react";
import { CardPlaceholder } from "./CardPlaceholder";

export const CardContainer = ({
  children,
  empty, // Pass node directly IF empty, otherwise undefined... bit crude but it'll do.
  error,
  footer,
  iconSrc,
  loading = false,
  missing = false,
  title,
}) => {
  console.log("EMPTY: %o", empty)
  // Handle error and loading in central place
  const renderCardContent = useCallback(() => {
    if (loading) {
      return <CardPlaceholder /> // TODO we might want to override this?
    }

    if (error) {
      return <p>{String(error)}</p>
    }

    if (empty !== undefined) {
      return empty
    }

    return children
  }, [children, empty, error, loading]);

  return (
    <div className={`card${missing ? " hidden_when_missing" : ""}`}>
      <h3>
        {iconSrc && (
          <img
            className="ui image icon"
            src={iconSrc}
            alt=""
          />
        )}
        {title}
      </h3>

      <div className="card-props">
        {renderCardContent()}
      </div>

      {footer}
    </div>
  );
};
