import { VariablesCard } from "./VariablesCard";
import { GenericCard } from "./GenericCard";
import { ContactCard } from "./ContactCard";
import { KeywordsCard } from "./KeywordsCard";
import { CoverageCard } from "./CoverageCard";

const renderers = {
    variables: VariablesCard,
    generic: GenericCard,
    contact: ContactCard,
    keywords: KeywordsCard,
    coverage: CoverageCard
};

export const CardRenderer = ({ renderer, ...props }) => {
    const Component = renderers[renderer];

    return <Component {...props} />;
};
