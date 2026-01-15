import * as dotenv from "dotenv";

dotenv.config();

console.log("🚀 WLSB Notification Service starting...");
console.log(
  "📍 Service: Report notification dispatcher (Slack + future channels)"
);
console.log("");


import("./workers/notification-worker");
