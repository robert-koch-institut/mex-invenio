// Single React root for the landing page. Cards are still laid out by Jinja,
// so for now we portal them into their existing [data-mex-card] elements.
import React, { useState } from "react";
import ReactDOM from "react-dom";

import { QueryClientProvider } from "@tanstack/react-query";
import { queryClient } from "./api";

import I18nWrapper from "./I18nWrapper";
import { CardRenderer } from "./cards";
import { SupportRecordRoot } from "./SupportRecordContainer";

export const LandingPageCards = () => {
  // Read the Jinja props once and clear the placeholders. This only runs
  // once i18n is ready, so the Jinja placeholder stays visible until then.
  // This is a temporary hack... when react is rendering ALL cards this won't be necessary.
  const [cards] = useState(() =>
    Array.from(document.querySelectorAll("[data-mex-card]"), element => {
      const props = JSON.parse(element.dataset.props);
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

export const LandingPage = () => (
  <QueryClientProvider client={queryClient}>
    <I18nWrapper>
      <LandingPageCards />
      <SupportRecordRoot />
    </I18nWrapper>
  </QueryClientProvider>
);

// Mount into the existing #support-record div for now, so the layout is unchanged.
const root = document.getElementById("support-record");

if (root) {
  ReactDOM.render(<LandingPage />, root);
}
