import API from "./axios";

export const sendAgentMessage = (messages, inputMode = "text") => API.post("/agent/chat", { messages, inputMode });
export const confirmAgentAction = (id) => API.post(`/agent/actions/${id}/confirm`);
export const cancelAgentAction = (id) => API.post(`/agent/actions/${id}/cancel`);