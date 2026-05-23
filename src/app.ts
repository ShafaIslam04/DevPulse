import express, { type Request, type Response } from "express";
import cors from "cors";
import { authRouter } from "./module/auth/auth.route";
import { issueRoute } from "./module/issues/issues.route";
import globalErrorHandler from "./module/middleware/globalErrorHandler";

const app = express();
app.use(express.json());
app.use(express.text());
app.use(express.urlencoded({ extended: true }));
const corsOptions = {
  origin: "http://localhost:3000",
  methods: ["GET", "POST", "PATCH", "DELETE"],
  credentials: true,
};
app.use(cors(corsOptions));

app.get("/", (req: Request, res: Response) => {
  res.status(200).json({
    message: "Welcome to DevPulse",
  });
});
app.use("/api/auth", authRouter);
app.use("/api/issues", issueRoute);
app.use(globalErrorHandler);

export default app;
