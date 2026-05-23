import { pool } from "../../db";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import config from "../../config";
import type { ISignUp, IUserLogIn } from "./auth.interface";
import { db } from "../../db/query";

const signUpIntoDb = async (payload: ISignUp) => {
  const { name, email, password, role } = payload;
  const hashPass = await bcrypt.hash(password, 10);
  const result = await db.query(
    `
    INSERT INTO users(name,email,password,role) VALUES 
    ($1,$2,$3,COALESCE($4,'contributor'))
    RETURNING * `,
    [name, email, hashPass, role],
  );
  return result;
};
const verifyLogIn = async (payload: IUserLogIn) => {
  const { email, password } = payload;
  const userData = await db.query(`SELECT * FROM users WHERE email=$1 `, [
    email,
  ]);
  const user = userData.rows[0];
  if (!user) {
    throw new Error("Invalid Credentials!");
  }
  const matchPassword = await bcrypt.compare(password, user.password);
  if (!matchPassword) {
    throw new Error("Invalid Credendials!");
  }
  const jwtPayload = {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
  };
  const accessToken = jwt.sign(jwtPayload, config.secret as string, {
    expiresIn: "1d",
  }) as string;
  return {
    token: accessToken,
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      created_at: user.created_at,
      updated_at: user.updated_at,
    },
  };
};
export const authService = {
  signUpIntoDb,
  verifyLogIn,
};
