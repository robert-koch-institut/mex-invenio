import { VariablesCard } from "./VariablesCard";
import { GenericCard } from "./GenericCard";
import { ContactCard } from "./ContactCard";
import { CoverageCard } from "./CoverageCard";
import { GroupedCard } from "./GroupedCard";

const renderers = {
    variables: VariablesCard,
    generic: GenericCard,
    contact: ContactCard,
    coverage: CoverageCard,
    grouped: GroupedCard
};

export const CardRenderer = ({ renderer, ...props }) => {
    const Component = renderers[renderer];

    return <Component {...props} />;
};
