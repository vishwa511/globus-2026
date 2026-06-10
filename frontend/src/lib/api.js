// NDJSON stream client for the Globus agent backend.

async function streamNdjson(url, body, onEvent) {
  const res = await fetch(url, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`${url} → ${res.status}`);
  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buf = "";
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    buf += decoder.decode(value, { stream: true });
    const lines = buf.split("\n");
    buf = lines.pop();
    for (const line of lines) {
      if (line.trim()) onEvent(JSON.parse(line));
    }
  }
  if (buf.trim()) onEvent(JSON.parse(buf));
}

export const startMission = (message, fanId, onEvent) =>
  streamNdjson("/api/missions", { message, fan_id: fanId }, onEvent);

export const approveOption = (missionId, optionId, onEvent) =>
  streamNdjson(`/api/missions/${missionId}/approve`, { option_id: optionId }, onEvent);

export const getState = () => fetch("/api/state").then((r) => r.json());
export const getHealth = () => fetch("/api/health").then((r) => r.json());
