import React from "react";

import { VariablesCard } from "./VariablesCard";
import { GenericCardDemo } from "./GenericCardDemo";
import { GenericCardRoot } from "./GenericCardRoot";

const renderers = {
    variables: VariablesCard,
    generic: GenericCardRoot,
    'generic-demo': GenericCardDemo
};

export const CardRenderer = ({ renderer, ...props }) => {
    const Component = renderers[renderer];

    return <Component {...props} />;
};
