import React from "react";
import { GenericCard } from "./GenericCard";
import { useGenericCardValues } from "../api";

export const GenericCardRoot = props => {
  const result = useGenericCardValues(
    props.recordId,
    props.values
  );

  return <GenericCard {...props} {...result} />;
};
