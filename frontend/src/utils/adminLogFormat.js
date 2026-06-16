const dateKeyFormatter = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Kolkata",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

const dateTimeFormatter = new Intl.DateTimeFormat("en-IN", {
  timeZone: "Asia/Kolkata",
  day: "2-digit",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  hour12: true,
});

const parseLogDate = (value) => {
  if (!value) return null;

  let normalizedValue = String(value);
  if (!normalizedValue.endsWith("Z") && !normalizedValue.includes("+")) {
    normalizedValue += "Z";
  }

  const parsed = new Date(normalizedValue);
  if (Number.isNaN(parsed.getTime())) return null;

  return parsed;
};

const tryParseJson = (value) => {
  if (typeof value !== "string") return null;

  const trimmed = value.trim();
  if (!trimmed) return null;
  if (!(trimmed.startsWith("{") || trimmed.startsWith("["))) return null;

  try {
    return JSON.parse(trimmed);
  } catch {
    return null;
  }
};

const toTitleCase = (value) =>
  String(value || "")
    .replace(/_/g, " ")
    .replace(/\b\w/g, (char) => char.toUpperCase());

const formatStructuredValue = (value, indentLevel = 0) => {
  const indent = "  ".repeat(indentLevel);

  if (Array.isArray(value)) {
    return value
      .map((item, index) => {
        if (item && typeof item === "object") {
          return [`${indent}Item ${index + 1}:`, formatStructuredValue(item, indentLevel + 1)]
            .filter(Boolean)
            .join("\n");
        }

        return `${indent}- ${String(item)}`;
      })
      .join("\n");
  }

  if (value && typeof value === "object") {
    return Object.entries(value)
      .map(([key, entryValue]) => {
        const label = `${indent}${toTitleCase(key)}:`;

        if (Array.isArray(entryValue) || (entryValue && typeof entryValue === "object")) {
          const nested = formatStructuredValue(entryValue, indentLevel + 1);
          return nested ? `${label}\n${nested}` : label;
        }

        return `${label} ${entryValue === null ? "N/A" : String(entryValue)}`;
      })
      .join("\n");
  }

  return `${indent}${String(value)}`;
};

export const formatLogDate = (value) => {
  const parsed = parseLogDate(value);
  if (!parsed) return "N/A";

  return dateTimeFormatter.format(parsed);
};

export const getLogDateKey = (value) => {
  const parsed = parseLogDate(value);
  if (!parsed) return "";

  return dateKeyFormatter.format(parsed);
};

export const formatLogContent = (value) => {
  if (value === null || value === undefined || value === "") {
    return "No content available.";
  }

  if (typeof value !== "string") {
    return formatStructuredValue(value);
  }

  const parsedJson = tryParseJson(value);
  if (parsedJson !== null) {
    return formatStructuredValue(parsedJson);
  }

  return value;
};

export const getLogPreview = (value, maxLength = 180) => {
  const formatted = formatLogContent(value);
  return formatted.length > maxLength ? `${formatted.slice(0, maxLength)}...` : formatted;
};
