import React, { useState } from "react";

import {
  CardContainer,
  CardProperty, CardValue,
  ToggleLessAllButton
} from "../CardComponents";
import { usePreviewBackwardsLinkedQueries } from "../../api";
import { getDisplayTitle } from "../displayUtils";

// TODO in theory the idea of a CardRenderer with "explore" leading to a search page isn't specific to variables... we could generalise this. That way the renderer TYPE is easy to configure, and we could hand this to another institution almost exactly the same, still allowing for fully custom card renderers. (Might need some sort of loader config)
export const VariablesCard = ({
  customFields = {},
  emptyLabel,
  iconSrc,
  labels = {},
  language,
  pageSize = 3,
  properties,
  recordId,
  title,
}) => {
  // Variables are a single backwards linked field in the config
  const field = properties[0].field;
  const mexId = customFields["mex:identifier"];

  const [showAll, setShowAll] = useState(false);

  const { preview, full } = usePreviewBackwardsLinkedQueries(
    recordId,
    field,
    {
      fetchFull: showAll,
      previewSize: pageSize
    }
  );

  const data = showAll && full.data ? full.data : preview.data;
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
      <CardProperty>
        <CardValue
          className="no-scroll-anchor"
        >
          {items.map(item => (
            <p key={item.url}>
              {getDisplayTitle(item.display_data, language)}
            </p>
          ))}

          {(preview.data?.has_more || showAll) && (
            <ToggleLessAllButton
              expanded={showAll}
              loading={showAll && full.isInitialLoading}
              onToggle={() => setShowAll(previous => !previous)}
              total={preview.data?.total}
            />
          )}
        </CardValue>

        {data?.total > 0 && (
          <a
            href={`/search/variables?resource=${encodeURIComponent(mexId)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="ui button primary link-like-button"
            style={{ marginTop: "1rem" }}
          >
            {labels.explore}
          </a>
        )}
      </CardProperty>
    </CardContainer>
  );
};
