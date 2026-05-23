import type { NextFunction, Request, Response } from "express";
import { authService } from "./auth.service";
import { sendError, sendSuccess } from "../../utility/response";
import { validateLogin, validateSignup } from "./auth.validation";

const signUp = async (req: Request, res: Response,next:NextFunction) => {
  try {
    const vaidationError = validateSignup(req.body);
    if(vaidationError){
     return sendError(res,400,vaidationError);
    }
    const result = await authService.signUpIntoDb(req.body);
    const { password, ...safeUser } = result.rows[0];

    return sendSuccess(res, 201, "User registered successfully", safeUser);
  } catch (error) {
    next(error)
  }
};

const logIn = async(req:Request,res:Response,next:NextFunction)=>{
try{
  const validateLogIn = validateLogin(req.body);
  if(validateLogIn){
    return sendError(res,400,validateLogIn);
  }
const result = await authService.verifyLogIn(req.body);
return sendSuccess(res,200,"Login successful",result)
}catch(error){
    next(error)
}
}
export const authController = {
  signUp,
  logIn 
};
