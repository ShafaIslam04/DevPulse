import type { ISignUp, IUserLogIn } from "./auth.interface";

export const validateSignup = (payload: ISignUp) => {
  const { name, email, password, role } = payload;

  if (!name || !email || !password) {
    return "all required fields must be provided";
  }

  if (password.length < 4) {
    return "Password must be at least 4 characters";
  }

  if (role && role !== "contributor" && role !== "maintainer") {
    return "Invalid role";
  }

  return null;
};

export const validateLogin = (payload: IUserLogIn) => {
  const { email, password } = payload;

  if (!email || !password) {
    return "Email and password are required";
  }

  return null;
};
