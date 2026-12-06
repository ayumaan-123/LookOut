import { useEffect, useState } from "react";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;

export const useLiveTinyfish = (mode) => {
  const [result, setResult] = useState({ state: "idle" });

  useEffect(() => {
    if (mode !== "live") {
      setResult({ state: "idle" });
      return undefined;
    }
    if (!BACKEND_URL) {
      setResult({ state: "error", message: "Live endpoint is not configured" });
      return undefined;
    }

    const controller = new AbortController();
    setResult({ state: "loading" });
    fetch(`${BACKEND_URL}/api/test-tinyfish`, { signal: controller.signal })
      .then((response) => response.json())
      .then((data) => {
        if (typeof data?.ok !== "boolean") throw new Error("Unexpected response");
        setResult({
          state: data.ok ? "success" : "error",
          status: data.status,
          title: data.sampleTitle,
          message: data.ok ? undefined : data.sampleTitle,
          checkedAt: new Date().toISOString(),
        });
      })
      .catch((error) => {
        if (error.name !== "AbortError") {
          setResult({ state: "error", message: "Live source check is unavailable" });
        }
      });

    return () => controller.abort();
  }, [mode]);

  return result;
};