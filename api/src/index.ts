
import express from "express";

const app = express();

const PORT = Number(process.env.PORT ?? 3000);

app.use(express.json());

app.get("/health", (_req, res) => {
  res.status(200).json({
    status: "ok",
    service: "tableturn-api"
  });
});

app.listen(PORT, "0.0.0.0", () => {
  console.log(`TableTurn API running on port ${PORT}`);
});
