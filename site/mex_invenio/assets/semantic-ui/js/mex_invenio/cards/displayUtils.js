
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

export const normaliseLinkedRecord = ({
  link_id,
  display_value,
  core,
  email,
}) => ({
  url: core ? `/records/mex/${link_id}` : link_id,
  display_data: display_value,
  core,
  email,
});

export const normaliseLinkedRecords = (linkedRecords = {}) =>
  Object.fromEntries(
    Object.entries(linkedRecords).map(([field, records]) => [
      field,
      records.map(normaliseLinkedRecord),
    ])
  );
