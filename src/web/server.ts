import app from "./app";

const PORT = process.env.PORT || 3001;

app.listen(PORT, () => {
  console.log(`🚀 WLSB Web Service running on port ${PORT}`);
  console.log(`📍 Service: User-facing API (Auth + Payments)`);
});
