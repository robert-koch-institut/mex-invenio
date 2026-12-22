import React from 'react';
import { useTranslation } from "react-i18next";
import { CardContainer, CardProperty, CardValue, DisplayValues } from "../../CardComponents";
import { KeywordTags } from "./KeywordTags";

export const KeywordsCard = ({
  customFields = {},
  iconSrc,
  language,
  pageSize = 3,
  properties,
  title,
  values = {},
}) => {
  const { t } = useTranslation();

  // Themes are normalised values. Keywords stay raw, because normalising
  // groups them into a single entry.
  const showTheme = properties.some(property => property.field === "mex:theme");
  const themes = values["mex:theme"] ?? [];
  const keywords = customFields["mex:keyword"] ?? [];

  const missing = !themes.length && !keywords.length;

  return (
    <CardContainer
      iconSrc={iconSrc}
      missing={missing}
      title={title}
    >
      {showTheme && (
        <CardProperty missing={!themes.length}>
          {themes.length ? (
            <DisplayValues
              values={themes}
              language={language}
              maxVisible={pageSize}
            />
          ) : (
            <CardValue>
              <i className="muted">{t("noTheme")}</i>
            </CardValue>
          )}
        </CardProperty>
      )}

      <CardProperty missing={!keywords.length}>
        <CardValue>
          {keywords.length ? (
            <KeywordTags
              keywords={keywords}
              maxVisible={pageSize}
            />
          ) : (
            <i className="muted">{t("noKeywords")}</i>
          )}
        </CardValue>
      </CardProperty>
    </CardContainer>
  );
};
