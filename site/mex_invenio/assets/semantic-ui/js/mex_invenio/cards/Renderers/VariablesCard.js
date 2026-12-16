import React, { useState } from "react";
import { useTranslation } from "react-i18next";

import { Button } from "semantic-ui-react";

import { CardContainer } from "../CardComponents";
import { usePreviewBackwardsLinkedQueries } from "../../api";
import { getDisplayTitle } from "../displayUtils";

// TODO in theory the idea of a CardRenderer with "explore" leading to a search page isn't specific to variables... we could generalise this. That way the renderer TYPE is easy to configure, and we could hand this to another institution almost exactly the same, still allowing for fully custom card renderers. (Might need some sort of loader config)
export const VariablesCard = ({
  emptyLabel,
  exploreLabel,
  field,
  iconSrc,
  language,
  mexId,
  pageSize = 3,
  recordId,
  title,
}) => {
  const { t } = useTranslation();
  const [showAll, setShowAll] = useState(false);

  const { preview, full } = usePreviewBackwardsLinkedQueries(
    recordId,
    field,
    { previewSize: pageSize }
  );

  const data = showAll && full.data
    ? full.data
    : preview.data;

  const items = data?.items ?? [];

  return (
    <CardContainer
      empty={
        preview.data?.total === 0
          ? <i className="muted">{emptyLabel}</i>
          : undefined
      }
      error={preview.error}
      iconSrc={iconSrc}
      loading={preview.isInitialLoading}
      title={title}
    >
      {items.map(item => (
        <p key={item.link_id}>
          {getDisplayTitle(item.display_value, language)}
        </p>
      ))}

      {(preview.data?.has_more || showAll) && (
        <Button
          type="button"
          className="link-like"
          disabled={!showAll && !full.data}
          aria-expanded={showAll}
          onClick={() => setShowAll(previous => !previous)}
        >
          {showAll
            ? `${t("Show less")} ▴`
            : `${t("Show all")} (${preview.data?.total}) ▾`}
        </Button>
      )}

      {data?.total > 0 && (
        <a
          href={`/search/variables?resource=${encodeURIComponent(mexId)}`}
          target="_blank"
          rel="noopener noreferrer"
          className="ui button primary link-like-button"
          style={{ marginTop: "1rem" }}
        >
          {exploreLabel}
        </a>
      )}
    </CardContainer>
  );
};
