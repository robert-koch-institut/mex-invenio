import React from "react";
import { useTranslation } from "react-i18next";
import { GenericCard } from "./GenericCard";

export const CoverageCard = ({
  minTypicalAge,
  maxTypicalAge,
  properties,
  values,
  ...props
}) => {
  const { t } = useTranslation();

  const hasMinAge = minTypicalAge != null;
  const hasMaxAge = maxTypicalAge != null;

  let ageLabel = t("Typical age");
  let ageValue = null;

  if (hasMinAge && hasMaxAge) {
    ageValue = `${minTypicalAge} - ${maxTypicalAge}`;
  } else if (hasMinAge) {
    ageLabel = t("Min. typical age");
    ageValue = String(minTypicalAge);
  } else if (hasMaxAge) {
    ageLabel = t("Max. typical age");
    ageValue = String(maxTypicalAge);
  }

  const coverageProperties = properties.map(property =>
    property.field === "typicalAge"
      ? { ...property, label: ageLabel }
      : property
  );

  const coverageValues = {
    ...values,
    typicalAge: ageValue !== null
      ? [{ display_data: [{ value: ageValue }] }]
      : [],
  };

  return (
    <GenericCard
      {...props}
      properties={coverageProperties}
      values={coverageValues}
    />
  );
};
