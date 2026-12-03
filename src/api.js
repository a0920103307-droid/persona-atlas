function sameOriginApiAvailable() {
  return ["http:", "https:"].includes(location.protocol);
}

async function apiFetch(path, options = {}) {
  if (!sameOriginApiAvailable()) throw new Error("API_UNAVAILABLE");
  const response = await fetch(path, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {}),
    },
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(payload.error || `API_${response.status}`);
    error.status = response.status;
    error.payload = payload;
    throw error;
  }
  return payload;
}

export async function createServerInvite({ invite, sessionId }) {
  return apiFetch("/api/invites", {
    method: "POST",
    body: JSON.stringify({ invite, sessionId }),
  });
}

export async function fetchServerInvite(token) {
  return apiFetch(`/api/invites/${encodeURIComponent(token)}`);
}

export async function consentServerInvite(token, sessionId) {
  return apiFetch(`/api/invites/${encodeURIComponent(token)}`, {
    method: "POST",
    body: JSON.stringify({ sessionId }),
  });
}

export async function revokeServerInvite(token, manageToken) {
  return apiFetch(`/api/invites/${encodeURIComponent(token)}/revoke`, {
    method: "POST",
    body: JSON.stringify({ manageToken }),
  });
}

export async function requestAiNarrative(payload) {
  return apiFetch("/api/narrative", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function sendRemoteEvent(event, sessionId) {
  if (!sameOriginApiAvailable()) return false;
  try {
    const response = await fetch("/api/events", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        eventId: event.id,
        name: event.name,
        sessionId,
        properties: event.properties,
      }),
      keepalive: true,
    });
    return response.status === 202;
  } catch {
    return false;
  }
}

export async function fetchApiHealth() {
  try {
    return await apiFetch("/api/health");
  } catch {
    return null;
  }
}

export async function createSocialCapture(payload) {
  return apiFetch("/api/captures", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function fetchSocialCapture(id) {
  return apiFetch(`/api/captures/${encodeURIComponent(id)}`);
}

export async function analyzeSocialCapture(id, sessionId) {
  return apiFetch(`/api/captures/${encodeURIComponent(id)}/analyze`, {
    method: "POST",
    body: JSON.stringify({ sessionId }),
  });
}

export async function deleteSocialCapture(id, deleteToken) {
  return apiFetch(`/api/captures/${encodeURIComponent(id)}`, {
    method: "DELETE",
    body: JSON.stringify({ deleteToken }),
  });
}

export async function createSocialPairInvite(captureId, sessionId) {
  return apiFetch("/api/social-pairs", {
    method: "POST",
    body: JSON.stringify({ captureId, sessionId }),
  });
}

export async function fetchSocialPair(token) {
  return apiFetch(`/api/social-pairs/${encodeURIComponent(token)}`);
}

export async function compareSocialPair(token, captureId, sessionId) {
  return apiFetch(`/api/social-pairs/${encodeURIComponent(token)}/compare`, {
    method: "POST",
    body: JSON.stringify({ captureId, sessionId }),
  });
}
