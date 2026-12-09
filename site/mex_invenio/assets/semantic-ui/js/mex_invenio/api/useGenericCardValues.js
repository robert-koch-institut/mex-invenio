import { useForwardLinkedRecords } from "../api";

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

export const useGenericCardValues = (recordId, values = {}) => {
  const { data, loading, error } = useForwardLinkedRecords(recordId);

  return {
    values: {
      ...values,
      ...normaliseLinkedRecords(data?.linked_records),
    },
    loading,
    error,
  };
};
