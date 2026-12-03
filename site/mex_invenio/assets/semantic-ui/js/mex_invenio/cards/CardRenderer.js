import React from "react";

import { VariablesCard } from "./VariablesCard";

// TODO add fallback renderer and other specific renderers
const renderers = {
    variables: VariablesCard
};

export const CardRenderer = ({ renderer, ...props }) => {
    const Component = renderers[renderer];

    return <Component {...props} />;
};
