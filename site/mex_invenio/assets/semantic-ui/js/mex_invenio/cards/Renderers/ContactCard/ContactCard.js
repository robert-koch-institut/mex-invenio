import {
  CardContainer,
  CardProperty,
  CardValue,
  DisplayValues,
} from "../../CardComponents";

import { useForwardLinkedRecords } from "../../../api";
import { normaliseLinkedRecord } from "../../displayUtils";
import { ContactReminder } from "./ContactReminder";
import { ContactValue } from "./ContactValue";

export const ContactCard = ({
  emptyLabel,
  field,
  iconSrc,
  language,
  pageSize = 3,
  recordId,
  title,
}) => {
  const {
    data,
    isInitialLoading: loading,
    error,
  } = useForwardLinkedRecords(recordId);

  const items = (
    data?.linked_records?.[field] ?? []
  ).map(normaliseLinkedRecord);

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
            <i className="muted">{emptyLabel}</i>
          </CardValue>
        )}
      </CardProperty>
    </CardContainer>
  );
};
