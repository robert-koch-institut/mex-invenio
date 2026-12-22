import React from "react";

import { Divider } from "semantic-ui-react";

import {
  CardContainer,
  CardSection,
  ResolvedCardProperty,
} from "../CardComponents";

import { useCardData } from "../useCardData";

export const GroupedCard = ({
  components,
  customFields = {},
  iconSrc,
  labels = {},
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
    customFields,
    pageSize,
    properties: components.flatMap(component => component.properties),
    recordId,
    values,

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
          <CardSection
            title={section.title}
            missing={section.missing}
          >
            {section.properties.map(property => (
              <ResolvedCardProperty
                key={`${property.field}-${Boolean(property.isBackwardsLinked)}`}
                labels={labels}
                language={language}
                pageSize={pageSize}
                property={property}
                recordId={recordId}
              />
            ))}
          </CardSection>

          {/* Might seem overly complex, but otherwise we might draw a divider below section 2 when section 3 and 4 are missing. Instead, look at ALL the following sections and determine there's at least one non-missing. */}
          {!section.missing &&
            sections.slice(index + 1).some(next => !next.missing) && (
              <Divider />
          )}

        </React.Fragment>
      ))}
    </CardContainer>
  );
};
