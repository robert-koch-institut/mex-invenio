import React, { useMemo } from "react";
import { useRecord, useForwardLinkedRecords } from "./api";
import { CardProperties, CardProperty, DisplayValues, normaliseLinkedRecords } from "./cards";
import { Header } from 'semantic-ui-react';
import { useSmartTranslation } from "./useSmartTranslation";

export const Record = ({ mexId, title }) => {
  const {
    data,
    isInitialLoading: loading,
    error
  } = useRecord(mexId);

  const { data: forwardData } = useForwardLinkedRecords(data?.id);

  const values = useMemo(() => ({
    ...data?.normalised,                                     // all plain metadata
    ...normaliseLinkedRecords(forwardData?.linked_records), // all forward links, fresh
  }), [data, forwardData]);

  const { t, smartT } = useSmartTranslation(data?.metadata?.["resource_type"]?.id);

  if (loading) return <p role="status">Loading… {mexId}</p>;
  if (error) return <p role="alert" style={{ color: "red" }}>Error: {error.message}</p>;

  const invenio_id = data.id;

  return (
    <div className="recordContent card card--only-layout">
      <p className="record--ids">
        <span className="muted">{mexId} | </span>
        <a  href={`/api/records/${invenio_id}`} aria-label={`View record ${invenio_id} as JSON`} >{invenio_id}</a>
      </p>

      <Header as="h3">{t(title)}</Header>
      <CardProperties>
        {Object.entries(values)
          .filter(([key]) => key !== "backwards_linked" && key !== "mex:identifier")
          // We want the results in a set order (and consistent with current behaviour)
          .sort(([aKey], [bKey]) => aKey.localeCompare(bKey))
          .map(([key, value]) => (
            <CardProperty
              key={key}
              className="row"
              LabelTag="div"
              labelClassName="key"
              label={smartT(key)}
            >
              <DisplayValues values={value} />
            </CardProperty>
          ))}
      </CardProperties>
    </div>
  );
};
