import React from "react";
import { CardContainer } from "./CardContainer";
import { useBackwardsLinkedRecords } from "../api";
import { getDisplayTitle } from "./displayUtils";

export const VariablesCard = ({
  field,
  iconSrc,
  language,
  pageSize,
  recordId,
  title,
}) => {
  const { data, loading, error } = useBackwardsLinkedRecords(
    recordId,
    field,
    { size: pageSize }
  );

  return (
    <CardContainer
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
        Showing {pageSize} of {data?.total} records
    </CardContainer>
  );
};
