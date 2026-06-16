export const isGoogleAuthError = (error) => {
  const status = error?.status || error?.code || error?.response?.status;
  const message = String(
    error?.message ||
      error?.response?.data?.error?.message ||
      error?.cause?.message ||
      ""
  ).toLowerCase();

  return (
    status === 401 ||
    status === 403 ||
    message.includes("invalid authentication credentials") ||
    message.includes("invalid credentials") ||
    message.includes("invalid_grant") ||
    message.includes("unauthorized") ||
    message.includes("insufficient permission") ||
    message.includes("login required")
  );
};

export const formatGoogleAuthError = () => ({
  error:
    "Google Gmail access is invalid or expired. Please reconnect your Google account and grant Gmail permissions again.",
  status: 401,
});
