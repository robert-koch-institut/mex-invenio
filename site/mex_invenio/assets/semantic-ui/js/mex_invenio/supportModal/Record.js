import React from "react";
import { CardProperties, CardProperty, DisplayValues } from "../cards";

const EXCLUDED_FIELDS = ["backwards_linked", "mex:identifier"];

export const Record = ({ mexId, recordId, values, getLabel, language }) => (
  <div className="recordContent card card--only-layout">
    <p className="record--ids">
      <span className="muted">{mexId} | </span>
      {/* Does feel like we ought to translate aria labels too */}
      <a href={`/api/records/${recordId}`} aria-label={`View record ${recordId} as JSON`}>{recordId}</a>
    </p>

    <CardProperties>
      {Object.entries(values)
        .filter(([key]) => !EXCLUDED_FIELDS.includes(key))
        // Set order, consistent with current behaviour
        .sort(([aKey], [bKey]) => aKey.localeCompare(bKey))
        .map(([key, value]) => (
          <CardProperty
            key={key}
            className="row"
            LabelTag="div"
            labelClassName="key"
            label={getLabel(key)}
          >
            <DisplayValues language={language} values={value} />
          </CardProperty>
        ))}
    </CardProperties>
  </div>
);
