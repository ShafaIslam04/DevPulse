import { Router } from "express";
import { authController } from "./auth.controller";

const route = Router();
route.post("/signup", authController.signUp);
route.post("/login", authController.logIn);

export const authRouter = route;
