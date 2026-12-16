import React, { useCallback } from "react";
import { CardContainer } from "../CardComponents";
import { useBackwardsLinkedRecords } from "../../api";
import { getDisplayTitle } from "../displayUtils";

// TODO in theory the idea of a CardRenderer with "explore" leading to a search page isn't specific to variables... we could generalise this. That way the renderer TYPE is easy to configure, and we could hand this to another institution almost exactly the same, still allowing for fully custom card renderers. (Might need some sort of loader config)
export const VariablesCard = ({
  emptyLabel,
  exploreLabel,
  field,
  iconSrc,
  language,
  mexId,
  pageSize,
  recordId,
  title,
}) => {
  const {
    data,
    isInitialLoading: loading,
    error
  } = useBackwardsLinkedRecords(
    recordId,
    field,
    { size: pageSize }
  );

  const renderEmpty = useCallback(() => {
    if (!loading && data?.total === 0) {
      return <i className="muted">{emptyLabel}</i>
    }

    return undefined;
  }, [data, loading]);

  return (
    <CardContainer
      empty={renderEmpty()}
      error={error}
      iconSrc={iconSrc}
      loading={loading}
      title={title}
    >
      {data?.items.map(item => (
        <p key={item.link_id}>
            {getDisplayTitle(item.display_value, language)}
        </p>
      ))}
      {data?.has_more &&
        <p key="hasMore_ellipsis">
          ...
        </p>
      }
      {/* TODO translate this */}
      <p>
        Showing {pageSize} of {data?.total} records
      </p>
      <p>
        INSERT SHOW MORE / SHOW ALL HERE
      </p>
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
