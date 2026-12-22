// Single React root for the landing page. Layout is still Jinja, so each column's cards are portalled into a slot.
import React, { useState } from "react";
import ReactDOM from "react-dom";

import { QueryClientProvider } from "@tanstack/react-query";
import { queryClient } from "./api";

import I18nWrapper from "./I18nWrapper";
import { CardRenderer } from "./cards";
import { SupportRecordProvider } from "./supportModal";
import { LandingHeader } from "./LandingHeader";

const CardColumn = ({ cards, shared }) =>
  cards.map(({ name, labels, ...card }) => (
    <CardRenderer
      key={name}
      // Card config overrides the shared page props (recordId, language, values...)
      {...shared}
      {...card}
      // Allow a card to override page default labels
      labels={{ ...shared.labels, ...labels }}
    />
  ));

export const LandingPageCards = ({ columns, shared }) => {
  // Find the column slots once and clear the Jinja placeholders. This only runs
  // once i18n is ready, so the placeholders stay visible until then.
  // Temporary until React owns the page layout.
  const [slots] = useState(() =>
    Object.keys(columns).map(column => {
      const element = document.querySelector(`[data-card-column="${column}"]`);
      element.innerHTML = "";
      return { column, element };
    })
  );

  return slots.map(({ column, element }) => (
    <React.Fragment key={column}>
      {ReactDOM.createPortal(
        <CardColumn cards={columns[column]} shared={shared} />,
        element
      )}
    </React.Fragment>
  ));
};

// Header portalled into its Jinja slot, replacing the title placeholder once i18n is ready.
// Temporary until React owns the page layout.
const LandingPageHeader = ({ header, shared }) => {
  const [element] = useState(() => {
    const slot = document.getElementById("landing-page-header");
    slot.innerHTML = "";
    return slot;
  });

  return ReactDOM.createPortal(<LandingHeader header={header} {...shared} />, element);
};

export const LandingPage = ({
  columns,
  header,
  shared
}) => {

  // Temporary slot until React owns the main column
  const toggleSlot = document.getElementById("missing-values-toggle");

  return (
    <QueryClientProvider client={queryClient}>
      <I18nWrapper>
        <SupportRecordProvider>
          <LandingPageHeader header={header} shared={shared} />
          <LandingPageCards columns={columns} shared={shared} />
        </SupportRecordProvider>
      </I18nWrapper>
    </QueryClientProvider>
  );
};

const root = document.getElementById("landing-page-root");

if (root) {
  const { columns, header, ...shared } = JSON.parse(root.dataset.landingPage);
  ReactDOM.render(
    <LandingPage
      columns={columns}
      header={header}
      shared={shared}
    />,
    root
  );
}
