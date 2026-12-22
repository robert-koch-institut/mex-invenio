// Single React root for the landing page. Cards are still laid out by Jinja,
// so for now we portal them into their existing [data-mex-card] elements.
import React, { useState } from "react";
import ReactDOM from "react-dom";

import { QueryClientProvider } from "@tanstack/react-query";
import { queryClient } from "./api";

import I18nWrapper from "./I18nWrapper";
import { CardRenderer } from "./cards";
import { SupportRecordProvider } from "./supportModal";

export const LandingPageCards = ({ shared }) => {
  // Read the Jinja props once and clear the placeholders. This only runs
  // once i18n is ready, so the Jinja placeholder stays visible until then.
  // This is a temporary hack... when react is rendering ALL cards this won't be necessary.
  const [cards] = useState(() =>
    Array.from(document.querySelectorAll("[data-mex-card]"), element => {
      // Card props win over the shared page props (recordId, language, values...)
      const props = { ...shared, ...JSON.parse(element.dataset.props) };
      element.innerHTML = "";
      return { element, props };
    })
  );

  return cards.map(({ element, props }, index) => (
    <React.Fragment key={index}>
      {ReactDOM.createPortal(<CardRenderer {...props} />, element)}
    </React.Fragment>
  ));
};

export const LandingPage = ({ shared }) => (
  <QueryClientProvider client={queryClient}>
    <I18nWrapper>
      <SupportRecordProvider>
        <LandingPageCards shared={shared} />
      </SupportRecordProvider>
    </I18nWrapper>
  </QueryClientProvider>
);

const root = document.getElementById("landing-page-root");

if (root) {
  // columns are only read by Jinja until cards are laid out from it
  const { columns, ...shared } = JSON.parse(root.dataset.landingPage);
  ReactDOM.render(<LandingPage shared={shared} />, root);
}
