import React from 'react';
import { useTranslation } from "react-i18next";
import { CardContainer, CardProperty, CardValue, DisplayValues } from "../../CardComponents";
import { KeywordTags } from "./KeywordTags";

export const KeywordsCard = ({
  iconSrc,
  keywords = [],
  language,
  pageSize = 3,
  showTheme = true,
  themes = [],
  title,
}) => {
  const { t } = useTranslation();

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
