import React from "react";
import { useTranslation } from "react-i18next";
import { GenericCard } from "./GenericCard";

export const CoverageCard = ({
  customFields = {},
  properties,
  values,
  ...props
}) => {
  const { t } = useTranslation();

  const minTypicalAge = customFields["mex:minTypicalAge"];
  const maxTypicalAge = customFields["mex:maxTypicalAge"];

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
      customFields={customFields}
      properties={coverageProperties}
      values={coverageValues}
    />
  );
};
