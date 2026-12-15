import React, { useState, useEffect, useCallback, useRef } from "react";

const LOCAL_TECH_TIPS = [
  {
    id: "fallback-1",
    category: "DSA",
    tip: "Understand the time and space complexity of your solution before submitting it."
  },
  {
    id: "fallback-2",
    category: "Technical Interviews",
    tip: "Practise explaining your coding approach aloud before technical interviews."
  },
  {
    id: "fallback-3",
    category: "Git & GitHub",
    tip: "Use meaningful commit messages when uploading projects to GitHub."
  },
  {
    id: "fallback-4",
    category: "DBMS",
    tip: "Revise SQL joins and normalization before database interviews."
  },
  {
    id: "fallback-5",
    category: "Resume Building",
    tip: "Include measurable achievements in your resume instead of generic descriptions."
  },
  {
    id: "fallback-6",
    category: "React",
    tip: "Keep component state minimal and compute derived stats cleanly with useMemo."
  },
  {
    id: "fallback-7",
    category: "Operating Systems",
    tip: "Review processes, threads, deadlocks, and memory paging before core CS rounds."
  },
  {
    id: "fallback-8",
    category: "Communication",
    tip: "Clarify input bounds and edge cases before coding in a live technical round."
  }
];

function pickNextNonRepeatingIndex(list, lastIndex) {
  if (!Array.isArray(list) || list.length === 0) return -1;
  if (list.length === 1) return 0;
  let nextIdx = Math.floor(Math.random() * list.length);
  if (nextIdx === lastIndex) {
    nextIdx = (lastIndex + 1) % list.length;
  }
  return nextIdx;
}

export default function DailyAdviceWidget() {
  const [tipData, setTipData] = useState({ tip: "", category: "Career Prep" });
  const [sourceLabel, setSourceLabel] = useState("NextOffer Career API");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const lastTipIdRef = useRef("");
  const lastIndexRef = useRef(-1);

  const fetchPlacementTip = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const response = await fetch(`/api/technical-tips.json?t=${Date.now()}`);
      if (!response.ok) {
        throw new Error(`Tip request failed (Status: ${response.status})`);
      }

      const payload = await response.json();
      const tipsList = Array.isArray(payload) ? payload : payload?.tips;
      if (!Array.isArray(tipsList) || tipsList.length === 0) {
        throw new Error("Empty tips payload");
      }

      const candidates = tipsList.filter(
        (item) => item?.tip && item.id !== lastTipIdRef.current
      );
      const pool = candidates.length > 0 ? candidates : tipsList;
      const chosenIndex = pickNextNonRepeatingIndex(pool, lastIndexRef.current);
      const chosen = pool[chosenIndex] || tipsList[0];

      lastTipIdRef.current = chosen.id || chosen.tip;
      lastIndexRef.current = chosenIndex;
      setTipData({
        tip: chosen.tip,
        category: chosen.category || "Career Prep"
      });
      setSourceLabel("Curated Technical Tips API");
    } catch {
      const fallbackPool = LOCAL_TECH_TIPS.filter((item) => item.id !== lastTipIdRef.current);
      const list = fallbackPool.length > 0 ? fallbackPool : LOCAL_TECH_TIPS;
      const nextIdx = pickNextNonRepeatingIndex(list, lastIndexRef.current);
      const fallback = list[nextIdx] || LOCAL_TECH_TIPS[0];

      lastTipIdRef.current = fallback.id;
      lastIndexRef.current = nextIdx;
      setTipData({ tip: fallback.tip, category: fallback.category });
      setSourceLabel("Curated Tech Fallback");
      setError("Live tips endpoint unavailable. Showing saved career tip.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchPlacementTip();
  }, [fetchPlacementTip]);

  return (
    <div
      style={{
        background: "linear-gradient(135deg, rgba(99, 102, 241, 0.1) 0%, rgba(6, 182, 212, 0.07) 100%)",
        border: "1px solid rgba(99, 102, 241, 0.25)",
        borderRadius: "var(--radius-lg)",
        padding: "18px 20px",
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        gap: "14px",
        flexWrap: "wrap"
      }}
    >
      <div style={{ display: "flex", alignItems: "flex-start", gap: "12px", flex: 1, minWidth: "min(100%, 220px)" }}>
        <span style={{ fontSize: "24px", lineHeight: "1" }} aria-hidden="true">
          💡
        </span>
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap", marginBottom: "6px" }}>
            <span className="badge-tag-purple" style={{ marginBottom: 0, padding: "2px 8px", fontSize: "10px" }}>
              TECHNICAL &amp; CAREER TIP · {tipData.category}
            </span>
            <span style={{ fontSize: "11px", color: "var(--text-muted)" }}>
              Source: {sourceLabel}
            </span>
          </div>

          {loading ? (
            <p role="status" style={{ fontSize: "13px", color: "var(--text-muted)", fontStyle: "italic", margin: 0 }}>
              Fetching technical &amp; placement advice...
            </p>
          ) : (
            <>
              {error && (
                <p role="status" style={{ fontSize: "11.5px", color: "var(--text-muted)", margin: "0 0 4px" }}>
                  {error}
                </p>
              )}
              <p style={{ fontSize: "14px", color: "var(--text-main)", fontWeight: 500, lineHeight: "1.5", margin: 0 }}>
                &ldquo;{tipData.tip}&rdquo;
              </p>
            </>
          )}
        </div>
      </div>

      <button
        type="button"
        onClick={fetchPlacementTip}
        disabled={loading}
        className="btn-secondary-dark"
        style={{ fontSize: "12px", padding: "8px 14px" }}
      >
        {loading ? "Fetching..." : "New Tip ↺"}
      </button>
    </div>
  );
}
