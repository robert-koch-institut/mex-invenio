export const settings = {
    // We _might_ want to declare these up via UI_SETTINGS as well in future, but review shows inconsistencies in ordering and choice of title fields across the applciation. Leaving as is for now to avoid introducing subtle bugs as part of this work.
    "RECORD_METADATA_TITLE_PROPERTIES": [
        "mex:title",
        "mex:name",
        "mex:fullName",
        "mex:label",
        "mex:officialName",
        "mex:email",
        "mex:familyName"
    ],
}
