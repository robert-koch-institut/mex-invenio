export const BASE_QUERY_KEY = ["MEX"];

export const BASE_RECORD_QUERY_KEY = [
  ...BASE_QUERY_KEY,
  "Record",
];

export const PID_RECORD_QUERY_KEY = (pid) => [
  ...BASE_RECORD_QUERY_KEY,
  "pid",
  pid,
];

export const MEX_RECORD_QUERY_KEY = (mexId) => [
  ...BASE_RECORD_QUERY_KEY,
  "mexId",
  mexId,
];

export const RECORD_DISPLAY_DATA_QUERY_KEY = (pid) => [
  ...PID_RECORD_QUERY_KEY(pid),
  "display_data",
];
