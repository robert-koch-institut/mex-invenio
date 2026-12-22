// Record header: type tags, title, description, details, missing values toggle, identifiers.
// Driven by the "header" config in UI_SETTINGS (see landing_page.py _header).
import React, { useState } from "react";

import { getDisplayTitle, ToggleLessAllButton } from "./cards";
import { MissingValuesToggle } from "./MissingValuesToggle";

// One string for all values of a field, in the page language
const joinTitles = (values = [], language) =>
  values.map(value => getDisplayTitle(value.display_data, language)).join(", ");

const HeaderTag = ({ tag, values, customFields, language }) => {
  // e.g. general/specific resource type, shown only if the first field has a value
  if (!values[tag.fields[0]]?.length) {
    return null;
  }

  const text = tag.fields
    .filter(field => values[field]?.length)
    .map(field => joinTitles(values[field], language))
    .join("/");

  // Colours are keyed by the raw value, e.g. the access restriction URL
  const color = tag.colors?.[customFields[tag.fields[0]]];

  return (
    <span
      className="tag"
      title={tag.label ?? undefined}
      style={color ? { backgroundColor: color } : undefined}
    >
      {text}
    </span>
  );
};

const TruncatedText = ({ text, maxLength, labels }) => {
  const [expanded, setExpanded] = useState(false);

  if (!maxLength || text.length <= maxLength) {
    return <p>{text}</p>;
  }

  return (
    <p>
      {expanded ? text : text.slice(0, maxLength)}{" "}
      <button
        type="button"
        className="ui button link-like"
        aria-expanded={expanded}
        onClick={() => setExpanded(previous => !previous)}
      >
        {expanded ? `${labels.showLess} ▴` : `${labels.showMore} ▾`}
      </button>
    </p>
  );
};

const Description = ({ description, values, language, labels }) => {
  const text = joinTitles(values[description.field], language);

  if (!text) {
    return (
      <section id="record-no_description" className="hidden_when_missing" style={{ marginTop: "1rem" }}>
        <p><i className="muted">{description.labels.empty ?? labels.empty}</i></p>
      </section>
    );
  }

  return (
    <section id="record-description" style={{ marginTop: "1rem" }}>
      <TruncatedText text={text} maxLength={description.maxLength} labels={labels} />
    </section>
  );
};

const Details = ({ details, values, language, labels }) => {
  const allMissing = details.every(detail => !values[detail.field]?.length);

  return (
    <section className={allMissing ? "detail hidden_when_missing" : "detail"}>
      {details.map(detail => {
        const text = joinTitles(values[detail.field], language);

        return text ? (
          <p key={detail.field} className="muted">
            <b>{detail.label}:</b> {text}
          </p>
        ) : (
          <p key={detail.field} className="muted hidden_when_missing">
            <b>{detail.label}:</b> <i className="muted">{labels.empty}</i>
          </p>
        );
      })}
    </section>
  );
};

const IdentifierValues = ({ values, language, maxVisible }) => {
  const [showAll, setShowAll] = useState(false);
  const visible = showAll ? values : values.slice(0, maxVisible);

  return (
    <span>
      {visible.map((value, index) => {
        const text = getDisplayTitle(value.display_data, language);

        return value.url ? (
          <a key={index} href={value.url} style={{ padding: "0 .5rem" }}>{text}</a>
        ) : (
          <span key={index} style={{ padding: "0 .5rem" }}>{text}</span>
        );
      })}

      {values.length > maxVisible && (
        <ToggleLessAllButton
          expanded={showAll}
          onToggle={() => setShowAll(previous => !previous)}
          total={values.length}
        />
      )}
    </span>
  );
};

const Identifiers = ({ identifiers, values, language, labels, pageSize }) => {
  const allMissing = identifiers.every(identifier => !values[identifier.field]?.length);

  return (
    <section id="record-ids" className={allMissing ? "hidden_when_missing" : undefined}>
      <div className="id-tags">
        {identifiers.map(identifier => {
          const items = values[identifier.field] ?? [];

          return (
            <div
              key={identifier.field}
              className={items.length ? "id-tag" : "id-tag hidden_when_missing"}
            >
              <div className="label">
                <div className="circle" />
                <p className="text">{identifier.label}</p>
              </div>
              {items.length ? (
                <IdentifierValues values={items} language={language} maxVisible={pageSize} />
              ) : (
                <i className="muted">{labels.empty}</i>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
};

export const LandingHeader = ({
  header,
  values = {},
  customFields = {},
  language,
  labels = {},
  pageSize = 3,
}) => {
  const alternativeTitle = header.alternativeTitle
    && joinTitles(values[header.alternativeTitle], language);

  return (
    <>
      <section id="record-tags" className="rel-mt-1">
        <div className="tags top-tags">
          <span className="tag resource-type">
            <img className="ui image icon--text" src={header.typeIconSrc} alt="" role="presentation" />
            {" "}{header.typeLabel}
          </span>
          {header.tags.map(tag => (
            <HeaderTag
              key={tag.fields.join()}
              tag={tag}
              values={values}
              customFields={customFields}
              language={language}
            />
          ))}
        </div>
      </section>

      <section id="record-title-section">
        <div className="first-line">
          <h1 id="record-title" className="wrap-overflowing-text">
            {joinTitles(values[header.title], language)}
          </h1>
        </div>
        {alternativeTitle && (
          <h2 id="record-alttitle" className="alttitle wrap-overflowing-text">
            {alternativeTitle}
          </h2>
        )}
      </section>

      {header.description && (
        <Description description={header.description} values={values} language={language} labels={labels} />
      )}

      {header.details.length > 0 && (
        <Details details={header.details} values={values} language={language} labels={labels} />
      )}

      <div className="ui divider" />

      <MissingValuesToggle labels={labels} />

      {header.identifiers.length > 0 && (
        <Identifiers
          identifiers={header.identifiers}
          values={values}
          language={language}
          labels={labels}
          pageSize={pageSize}
        />
      )}
    </>
  );
};
