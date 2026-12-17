"use client";
export default function Failure({
  reset,
}: {
  error: Error;
  reset: () => void;
}) {
  return (
    <div className="empty space">
      <h1>The studio could not open this page.</h1>
      <button className="btn outline" onClick={reset}>
        Try again
      </button>
    </div>
  );
}
