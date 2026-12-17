import React from "react";

import {
  CardContainer,
  CardSection,
  ResolvedCardProperty,
} from "../CardComponents";

import { useCardData } from "../useCardData";

export const GroupedCard = ({
  components,
  emptyLabel,
  iconSrc,
  language,
  pageSize = 3,
  recordId,
  title,
  values,
}) => {
  const {
    resolveProperty,
    loading,
    error,
  } = useCardData({
    recordId,
    properties: components.flatMap(component => component.properties),
    values,
    pageSize,
  });

  const sections = components.map(component => {
    const properties = component.properties.map(resolveProperty);

    return {
      ...component,
      properties,
      missing: properties.every(property => property.missing),
    };
  });

  const missing = !loading && !error &&
    sections.every(section => section.missing);

  return (
    <CardContainer
      className="long"
      error={error}
      iconSrc={iconSrc}
      loading={loading}
      missing={missing}
      title={title}
      wrapProperties={false}
    >
      {sections.map((section, index) => (
        <React.Fragment key={index}>
          {index > 0 &&
            !section.missing &&
            !sections[index - 1].missing && (
              <div className="ui divider" />
            )}

          <CardSection
            title={section.title}
            missing={section.missing}
          >
            {section.properties.map(property => (
              <ResolvedCardProperty
                key={`${property.field}-${Boolean(property.isBackwardsLinked)}`}
                property={property}
                emptyLabel={emptyLabel}
                language={language}
                pageSize={pageSize}
                recordId={recordId}
              />
            ))}
          </CardSection>
        </React.Fragment>
      ))}
    </CardContainer>
  );
};
