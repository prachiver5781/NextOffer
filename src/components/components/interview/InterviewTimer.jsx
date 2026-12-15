import React, { useEffect, useState, useRef } from "react";

/**
 * Isolated countdown timer component so 1-second ticks do not re-render parent question inputs.
 */
const InterviewTimer = React.memo(function InterviewTimer({
  initialSeconds,
  isRunning,
  onElapsedChange,
  onTimeExpired
}) {
  const [secondsLeft, setSecondsLeft] = useState(initialSeconds);
  const expiredCalledRef = useRef(false);

  useEffect(() => {
    setSecondsLeft(initialSeconds);
    expiredCalledRef.current = false;
  }, [initialSeconds]);

  useEffect(() => {
    if (typeof onElapsedChange === "function") {
      onElapsedChange(Math.max(0, initialSeconds - secondsLeft));
    }
  }, [secondsLeft, initialSeconds, onElapsedChange]);

  useEffect(() => {
    if (!isRunning) return undefined;
    if (secondsLeft <= 0) {
      if (!expiredCalledRef.current) {
        expiredCalledRef.current = true;
        onTimeExpired?.();
      }
      return undefined;
    }

    const intervalId = setInterval(() => {
      setSecondsLeft((prev) => Math.max(0, prev - 1));
    }, 1000);

    return () => clearInterval(intervalId);
  }, [isRunning, secondsLeft, onTimeExpired]);

  const mins = Math.floor(secondsLeft / 60);
  const secs = secondsLeft % 60;

  return (
    <strong
      data-testid="interview-timer-display"
      className="mi-timer"
      style={{ color: secondsLeft < 60 ? "#f87171" : "inherit" }}
    >
      {String(mins).padStart(2, "0")}:{String(secs).padStart(2, "0")}
    </strong>
  );
});

export default InterviewTimer;
