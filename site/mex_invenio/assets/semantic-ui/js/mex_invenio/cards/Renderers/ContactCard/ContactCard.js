import {
  CardContainer,
  CardProperty,
  CardValue,
  DisplayValues,
} from "../../CardComponents";

import { useForwardLinkedRecords } from "../../../api";
import { ContactReminder } from "./ContactReminder";
import { ContactValue } from "./ContactValue";

export const ContactCard = ({
  labels = {},
  iconSrc,
  language,
  pageSize = 3,
  properties,
  recordId,
  title,
}) => {
  // Contact cards show a single linked field from UI_SETTINGS
  const field = properties[0].field;

  const {
    data,
    isInitialLoading: loading,
    error,
  } = useForwardLinkedRecords(recordId);

  const items = data?.linked_records?.[field] ?? [];

  const missing = !loading && !error && !items.length;

  return (
    <CardContainer
      error={error}
      footer={
        !loading && !error
          ? <ContactReminder language={language} />
          : undefined
      }
      iconSrc={iconSrc}
      loading={loading}
      missing={missing}
      title={title}
    >
      <CardProperty>
        {items.length ? (
          <DisplayValues
            values={items}
            language={language}
            maxVisible={pageSize}
            ValueComponent={ContactValue}
          />
        ) : (
          <CardValue>
            <i className="muted">{labels.empty}</i>
          </CardValue>
        )}
      </CardProperty>
    </CardContainer>
  );
};
