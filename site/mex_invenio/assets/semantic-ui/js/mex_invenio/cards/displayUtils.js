
// Setup place to handle display title translation
// Can't come from Jinja as these are data driven
export const getDisplayTitle = (values = [], language = "en") => {
    const matching = values.filter(v => v.language === language);
    const untranslated = values.filter(v => !v.language);

    const selected = matching.length > 0
        ? [...matching, ...untranslated]
        : values;

    return selected.map(v => v.value).join(", ");
};
