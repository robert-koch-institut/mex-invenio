import { VariablesCard } from "./VariablesCard";
import { GenericCard } from "./GenericCard";
import { ContactCard } from "./ContactCard";

const renderers = {
    variables: VariablesCard,
    generic: GenericCard,
    contact: ContactCard
};

export const CardRenderer = ({ renderer, ...props }) => {
    const Component = renderers[renderer];

    return <Component {...props} />;
};
