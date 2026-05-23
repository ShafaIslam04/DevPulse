import type { NextFunction, Request, Response } from "express";
import type { JwtPayload } from "jsonwebtoken";
import { sendError } from "../../utility/response";
import { db } from "../../db/query";

const issueAccess = () => {
  return async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { id } = req.params;

      const user = req.user as JwtPayload;

      const issueResult = await db.query(`SELECT * FROM issues WHERE id=$1`, [
        id,
      ]);

      const issue = issueResult.rows[0];

      if (!issue) {
        return sendError(res, 404, "Issue not found");
      }

      if (user.role === "maintainer") {
        return next();
      }

      if (user.role === "contributor") {
        if (user.id !== issue.reporter_id) {
          return sendError(res, 403, "You can only update your own issue");
        }

        if (issue.status.trim().toLowerCase() !== "open") {
          return sendError(res, 403, "You can only update open issues");
        }

        return next();
      }

      return sendError(res, 403, "Forbidden");
    } catch (error) {
      next(error);
    }
  };
};

export default issueAccess;
