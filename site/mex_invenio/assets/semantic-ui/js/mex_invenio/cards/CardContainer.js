import React, { useCallback } from "react";

export const CardContainer = ({
  children,
  error,
  iconSrc,
  loading = false,
  title,
}) => {
  // Handle error and loading in central place
  const renderCardContent = useCallback(() => {
    if (loading) {
      return <p>Loading...</p> // TODO Translate this
    }

    if (error) {
      return <p>{String(error)}</p>
    }

    return children
  }, [children, error, loading]);

  return (
    <div className="card">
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
    </div>
  );
};
