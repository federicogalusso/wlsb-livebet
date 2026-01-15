import app from "./app";

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log(`🚀 WLSB Core Service running on port ${PORT}`);
  console.log(
    `📍 Service: Business logic (Criteria, Events, Bets, Results, Reports)`
  );
});

import "./workers/event-worker";
