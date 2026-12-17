import React from "react";
import { useRecord } from "./api";
import { CardProperties, CardProperty, DisplayValues } from "./cards";
import { Header } from 'semantic-ui-react';
import { useSmartTranslation } from "./useSmartTranslation";

export const Record = ({ mexId, title }) => {
  const {
    data,
    isInitialLoading: loading,
    error
  } = useRecord(mexId);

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
        {Object.entries(data.normalised)
          .filter(([key]) => key !== "backwards_linked" && key !== "mex:identifier")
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
