import type { NextFunction, Request, Response } from "express";
import { sendError } from "../../utility/response";
import jwt, { type JwtPayload } from "jsonwebtoken";
import config from "../../config";
import { pool } from "../../db";
import type { ROLES } from "../../types";
import { db } from "../../db/query";

const auth = (...roles: ROLES[]) => {
  console.log("roles", roles);
  return async (req: Request, res: Response, next: NextFunction) => {
    try {
      const token = req.headers.authorization;
      if (!token) {
        return sendError(res, 401, "Unauthorized Access!");
      }
      const decoded = jwt.verify(
        token as string,
        config.secret as string,
      ) as JwtPayload;
      const user = await db.query(
        `
            SELECT * FROM users WHERE email=$1`,
        [decoded.email],
      );

      if (user.rows.length === 0) {
        return sendError(res, 404, "User Not Found");
      }
      if (roles.length && !roles.includes(user.rows[0].role)) {
        console.log(user.rows[0].role);

        return sendError(res, 403, "Forbidden");
      }

      req.user = decoded;
      return next();
    } catch (error) {
      return next(error);
    }
  };
};
export default auth;
