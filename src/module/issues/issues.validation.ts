

import type { ICreateIssue, IUpdateIssue } from "./issue.interface";

export const validateCreateIssue = (payload: ICreateIssue) => {
  const { title, description, type } = payload;

  if (!title || !description || !type) {
    return "All fields are required";
  }

  if (title.length > 150) {
    return "Title can not exceed 150 characters";
  }

  if (description.length < 20) {
    return "Description must be at least 20 characters";
  }

  if (type !== "bug" && type !== "feature_request") {
    return "Invalid issue type";
  }

  return null;
};

export const validateUpdateIssue = (payload: IUpdateIssue) => {
  const { title, description, type } = payload;

  if (title && title.length > 150) {
    return "Title can not exceed 150 characters";
  }

  if (description && description.length < 20) {
    return "Description must be at least 20 characters";
  }

  if (type && type !== "bug" && type !== "feature_request") {
    return "Invalid issue type";
  }

  return null;
};
