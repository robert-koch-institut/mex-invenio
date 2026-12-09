import React, { useState } from "react";
import { GenericCard } from "./GenericCard";
import { MetadataCompletenessCard } from "./MetadataCompletenessCard";
import { useGenericCardValues } from "../api";

export const GenericCardDemo = props => {
  const [displayMode, setDisplayMode] = useState("populated");

  const { values, loading, error } = useGenericCardValues(
    props.recordId,
    props.values
  );

  return (
    <>
      <GenericCard
        {...props}
        values={values}
        loading={loading}
        error={error}
        displayMode={displayMode}
      />

      {!loading && !error && (
        <MetadataCompletenessCard
          properties={props.properties}
          values={values}
          displayMode={displayMode}
          onDisplayModeChange={setDisplayMode}
        />
      )}
    </>
  );
};
