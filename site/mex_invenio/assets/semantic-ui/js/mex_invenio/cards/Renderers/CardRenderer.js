import { VariablesCard } from "./VariablesCard";
import { GenericCard } from "./GenericCard";
import { ContactCard } from "./ContactCard";
import { KeywordsCard } from "./KeywordsCard";

const renderers = {
    variables: VariablesCard,
    generic: GenericCard,
    contact: ContactCard,
    keywords: KeywordsCard
};

export const CardRenderer = ({ renderer, ...props }) => {
    const Component = renderers[renderer];

    return <Component {...props} />;
};
