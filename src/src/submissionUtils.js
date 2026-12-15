const LEGACY_STORAGE_KEY = "nextoffer-submissions";

export function resolveSubmissionUserKey(userOrKey) {
  if (!userOrKey) return "";
  if (typeof userOrKey === "string") return userOrKey.trim().toLowerCase();
  const id = userOrKey.id || userOrKey.email || "";
  return String(id).trim().toLowerCase();
}

export function getSubmissionsStorageKey(userOrKey) {
  const identity = resolveSubmissionUserKey(userOrKey);
  return identity ? `nextoffer_submissions_${identity}` : LEGACY_STORAGE_KEY;
}

export function inferRecordType(item = {}) {
  if (item.recordType === "interview" || item.recordType === "practice") {
    return item.recordType;
  }
  if (item.source === "Mock Interview" || Array.isArray(item.questions)) {
    return "interview";
  }
  return "practice";
}

function safeReadSubmissionsArray(key) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function safeWriteSubmissionsArray(key, list) {
  try {
    localStorage.setItem(key, JSON.stringify(list));
  } catch {
    /* ignore storage quota errors */
  }
}

export function getSubmissions(userOrKey = null, recordType = null) {
  const identity = resolveSubmissionUserKey(userOrKey);
  let records = [];

  if (identity) {
    const scoped = safeReadSubmissionsArray(getSubmissionsStorageKey(identity));
    const legacy = safeReadSubmissionsArray(LEGACY_STORAGE_KEY).filter(
      (item) => item && (!item.userKey || item.userKey === identity)
    );
    const seen = new Set();
    for (const item of [...scoped, ...legacy]) {
      if (!item || !item.id || seen.has(item.id)) continue;
      seen.add(item.id);
      records.push({ ...item, recordType: inferRecordType(item) });
    }
  } else {
    records = safeReadSubmissionsArray(LEGACY_STORAGE_KEY)
      .filter(Boolean)
      .map((item) => ({ ...item, recordType: inferRecordType(item) }));
  }

  if (recordType) {
    return records.filter((item) => item.recordType === recordType);
  }
  return records;
}

export function saveSubmission(submission, userOrKey = null) {
  const identity = resolveSubmissionUserKey(userOrKey || submission?.userKey);
  const storageKey = getSubmissionsStorageKey(identity);
  const existing = safeReadSubmissionsArray(storageKey);

  const recordType = inferRecordType(submission);
  const id = submission?.id || `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

  if (existing.some((item) => item && item.id === id)) {
    return existing;
  }

  const newSubmission = {
    id,
    date: new Date().toLocaleString(),
    ...submission,
    recordType,
    ...(identity ? { userKey: identity } : {})
  };

  const updated = [newSubmission, ...existing];
  safeWriteSubmissionsArray(storageKey, updated);
  return updated;
}

export function deleteSubmission(id, userOrKey = null) {
  const identity = resolveSubmissionUserKey(userOrKey);
  if (identity) {
    const scopedKey = getSubmissionsStorageKey(identity);
    const updatedScoped = safeReadSubmissionsArray(scopedKey).filter((item) => item && item.id !== id);
    safeWriteSubmissionsArray(scopedKey, updatedScoped);

    const legacy = safeReadSubmissionsArray(LEGACY_STORAGE_KEY);
    if (legacy.some((item) => item && item.id === id && (!item.userKey || item.userKey === identity))) {
      safeWriteSubmissionsArray(
        LEGACY_STORAGE_KEY,
        legacy.filter((item) => !(item && item.id === id && (!item.userKey || item.userKey === identity)))
      );
    }
    return getSubmissions(identity);
  }

  const updated = safeReadSubmissionsArray(LEGACY_STORAGE_KEY).filter((item) => item && item.id !== id);
  safeWriteSubmissionsArray(LEGACY_STORAGE_KEY, updated);
  return updated;
}

export function clearSubmissions(userOrKey = null, recordType = null) {
  const identity = resolveSubmissionUserKey(userOrKey);
  if (identity) {
    const scopedKey = getSubmissionsStorageKey(identity);
    if (!recordType) {
      localStorage.removeItem(scopedKey);
      const legacy = safeReadSubmissionsArray(LEGACY_STORAGE_KEY).filter(
        (item) => item && item.userKey && item.userKey !== identity
      );
      safeWriteSubmissionsArray(LEGACY_STORAGE_KEY, legacy);
      return [];
    }

    const remainingScoped = safeReadSubmissionsArray(scopedKey).filter(
      (item) => inferRecordType(item) !== recordType
    );
    safeWriteSubmissionsArray(scopedKey, remainingScoped);

    const remainingLegacy = safeReadSubmissionsArray(LEGACY_STORAGE_KEY).filter(
      (item) =>
        !(
          item &&
          (!item.userKey || item.userKey === identity) &&
          inferRecordType(item) === recordType
        )
    );
    safeWriteSubmissionsArray(LEGACY_STORAGE_KEY, remainingLegacy);
    return remainingScoped;
  }

  if (!recordType) {
    localStorage.removeItem(LEGACY_STORAGE_KEY);
    return [];
  }
  const remaining = safeReadSubmissionsArray(LEGACY_STORAGE_KEY).filter(
    (item) => inferRecordType(item) !== recordType
  );
  safeWriteSubmissionsArray(LEGACY_STORAGE_KEY, remaining);
  return remaining;
}
