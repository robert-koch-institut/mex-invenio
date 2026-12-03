// FIXME we will eventually _replace_ this with a single mounted react root for the landing page, or at least ALL the cards, and there will be no need for this. For now though we need to mount the individual cards as controlled by Jinja

import React from "react";
import ReactDOM from "react-dom";

import { CardRenderer } from "./CardRenderer";

export const mountCards = () => {
    document.querySelectorAll("[data-mex-card]").forEach(element => {
      // Get the props from the card attributes (from Jinja)
      const props = JSON.parse(element.dataset.props);

        console.log("Mounting card", element.id, props);

        // TODO TBD - do we want to include a React Query provider here (single query context)
        ReactDOM.render(
            <CardRenderer {...props} />,
            element
        );
    });
};
