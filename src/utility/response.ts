import type { Response } from "express";

export const sendSuccess = <T>(
  res: Response,
  statusCode: number,
  message?: string | null,
  data?: T,
) => {
  const responseData: any = {
    success: true,
  };

  if (message !== undefined && message !== null) {
    responseData.message = message;
  }

  if (data !== undefined) {
    responseData.data = data;
  }

  return res.status(statusCode).json(responseData);
};
export const sendError = (
  res: Response,
  statusCode: number,
  message: string,
  errors?: any,
) => {
  return res.status(statusCode).json({
    success: false,
    message,
    errors,
  });
};
