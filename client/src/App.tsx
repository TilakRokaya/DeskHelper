import { useEffect, useState } from "react";
import type { HealthResponse } from "shared";

function App() {
  const [status, setStatus] = useState("checking...");

  useEffect(() => {
    fetch("/api/health")
      .then((res) => {
        if (!res.ok) throw new Error(`Health check failed: ${res.status}`);
        return res.json() as Promise<HealthResponse>;
      })
      .then((health) => setStatus(health.status))
      .catch(() => setStatus("not reachable"));
  }, []);

  return (
    <div>
      <h1>HelpDesk</h1>
      <p>Server status: {status}</p>
    </div>
  );
}

export default App;
