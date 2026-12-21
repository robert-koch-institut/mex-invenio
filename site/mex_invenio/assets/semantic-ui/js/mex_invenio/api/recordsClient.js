import { http } from "./http";

export const recordsClient = {
  async getRecord(
    mexId,
    params
  ) {
    const response = await http.get(
      `/records/mex/${encodeURIComponent(mexId)}/json`,
      { params }
    );

    return response.data;
  },

  async getForwardLinkedRecords(recordId, params) {
    const response = await http.get(
      `/api/records/${encodeURIComponent(recordId)}/display_data`,
      { params }
    );

    return response.data;
  },

  async getBackwardsLinkedRecords(recordId, field, params) {
    const response = await http.get(
      `/api/records/${encodeURIComponent(recordId)}/display_data/backwards/${encodeURIComponent(field)}`,
      { params }
    );

    return response.data;
  },
};
