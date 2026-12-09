import React from "react";

import { VariablesCard } from "./VariablesCard";
import { GenericCard } from "./GenericCard";

const renderers = {
    variables: VariablesCard,
    generic: GenericCard,
};

export const CardRenderer = ({ renderer, ...props }) => {
    const Component = renderers[renderer];

    return <Component {...props} />;
};
