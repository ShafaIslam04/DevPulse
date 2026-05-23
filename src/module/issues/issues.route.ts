import { Router } from "express";
import { issueController } from "./issues.controller";
import { USER_ROLE } from "../../types";
import auth from "../../middleware/auth.middleware";
import issueAccess from "../../middleware/issueAccess.middleware";


const route = Router();
route.post(
  "/",
  auth(USER_ROLE.contributor, USER_ROLE.maintainer),
  issueController.createIssues,
);
route.get("/", issueController.getAllIssues);
route.get("/:id", issueController.getIssuesById);
route.patch("/:id", auth(), issueAccess(), issueController.updateIssues);
route.delete("/:id", auth(USER_ROLE.maintainer), issueController.deleteIssues);
export const issueRoute = route;
