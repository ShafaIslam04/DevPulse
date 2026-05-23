import type { NextFunction, Request, Response } from "express";
import { issueService } from "./issues.service";
import { sendError, sendSuccess } from "../../utility/response";
import { validateCreateIssue, validateUpdateIssue } from "./issues.validation";

const createIssues = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const validateIssues = validateCreateIssue(req.body);
    if (validateIssues) {
      return sendError(res, 400, validateIssues);
    }
    const reporter_id = req.user.id;
    const result = await issueService.createIssuesIntoDb(req.body, reporter_id);

    return sendSuccess(res, 201, "Issue created successfully", result.rows[0]);
  } catch (error) {
    next(error);
  }
};
const getAllIssues = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const data = await issueService.getAllIssuesFromDb(req.query);
    if (!data) {
      return sendError(res, 404, "Issues Not Found!");
    }

    return sendSuccess(res, 200, null, data);
  } catch (error) {
    next(error);
  }
};
const getIssuesById = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const { id } = req.params;
    const result = await issueService.getIssuesByIdFromDb(id as string);
    if (!result) {
      return sendError(res, 404, "Issue not found!");
    }

    return sendSuccess(res, 200, null, result);
  } catch (error) {
    next(error);
  }
};
const updateIssues = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  const { id } = req.params;
  const { title, description, type } = req.body;
  try {
    const validateUpdate = validateUpdateIssue(req.body);
    if (validateUpdate) {
      return sendError(res, 400, validateUpdate);
    }
    const result = await issueService.updateIssuesIntoDb(
      id as string,
      req.body,
    );
    if (result.rows.length === 0) {
      return sendError(res, 404, "Issue not found");
    }
    return sendSuccess(res, 200, "Issue updated successfully", result.rows[0]);
  } catch (error) {
    next(error);
  }
};

const deleteIssues = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  const { id } = req.params;
  try {
    const result = await issueService.deleteIssuesIntoDb(id as string);
    if (result.rowCount === 0) {
      return sendError(res, 404, "Issue not found!");
    }
    return sendSuccess(res, 200, "Issue deleted successfully");
  } catch (error) {
    next(error);
  }
};

export const issueController = {
  createIssues,
  getAllIssues,
  getIssuesById,
  updateIssues,
  deleteIssues,
};
