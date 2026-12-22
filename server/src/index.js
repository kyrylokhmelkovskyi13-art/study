import express from "express";
import helmet from "helmet";

const app = express();
const port = Number(process.env.PORT || 3000);

app.disable("x-powered-by");
app.use(helmet());
app.use(express.json({ limit: "32kb" }));

app.get("/health", (_req, res) => {
  res.json({ ok: true, service: "void-study-api", integration: "not-configured" });
});

// No grades, OAuth tokens, or student information are served until
// authentication, authorization, and private storage are implemented.
app.get("/api/me/grades", (_req, res) => {
  res.status(503).json({
    error: "not_configured",
    message: "Google Classroom sync is not configured yet."
  });
});

app.listen(port, "0.0.0.0", () => {
  console.log(`VOID STUDY API listening on port ${port}`);
});
