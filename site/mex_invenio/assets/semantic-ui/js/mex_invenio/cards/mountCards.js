// FIXME we will eventually _replace_ this with a single mounted react root for the landing page, or at least ALL the cards, and there will be no need for this. For now though we need to mount the individual cards as controlled by Jinja

import React from "react";
import ReactDOM from "react-dom";

import { QueryClientProvider } from "@tanstack/react-query";
import I18nWrapper from "../I18nWrapper";

import { queryClient } from "../api";

import { CardRenderer } from "./Renderers";

export const mountCards = () => {
    document.querySelectorAll("[data-mex-card]").forEach(element => {
      // Get the props from the card attributes (from Jinja)
      const props = JSON.parse(element.dataset.props);

        ReactDOM.render(
          <QueryClientProvider client={queryClient}>
            <I18nWrapper>
              <CardRenderer {...props} />
            </I18nWrapper>
          </QueryClientProvider>,
          element
        );
    });
};
