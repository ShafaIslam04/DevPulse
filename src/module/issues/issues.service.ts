import config from "../../config";
import jwt, { type JwtPayload } from "jsonwebtoken";
import type { ICreateIssue, IIssueQuery, IReporter, IUpdateIssue } from "./issue.interface";

import { db } from "../../db/query";

const createIssuesIntoDb = async (
  payload: ICreateIssue,
  reporter_id: number,
) => {
  const { title, description, type } = payload;
  const result = await db.query(
    `
        INSERT INTO issues(title,description,type,reporter_id)
        VALUES($1,$2,$3,$4) 
        RETURNING *`,
    [title, description, type, reporter_id],
  );
  return result;
};

const getAllIssuesFromDb = async (query: IIssueQuery) => {
  const { sort = "newest", type, status } = query;

  let sql = `SELECT * FROM issues WHERE 1=1`;
  const values: any[] = [];
  let idx = 1;

  if (type) {
    sql += ` AND type = $${idx}`;
    values.push(type);
    idx++;
  }

  if (status) {
    sql += ` AND status = $${idx}`;
    values.push(status);
    idx++;
  }

  sql +=
    sort === "oldest"
      ? ` ORDER BY created_at ASC`
      : ` ORDER BY created_at DESC`;

  const issuesResult = await db.query(sql, values);
  const issues = issuesResult.rows;

  const reporterIds = [...new Set(issues.map((i) => i.reporter_id))];

  let reporters: IReporter[] = [];

  if (reporterIds.length > 0) {
    const usersResult = await db.query(
      `SELECT id, name, role FROM users WHERE id = ANY($1)`,
      [reporterIds],
    );

    reporters = usersResult.rows;
  }

  const finalData = issues.map((issue) => {
    const reporter = reporters.find((r) => r.id === issue.reporter_id);

    return {
      id: issue.id,
      title: issue.title,
      description: issue.description,
      type: issue.type,
      status: issue.status,

      reporter: reporter || null,

      created_at: issue.created_at,
      updated_at: issue.updated_at,
    };
  });

  return finalData;
};

const getIssuesByIdFromDb = async (id: string) => {
  const issueResult = await db.query(
    `
    SELECT * FROM issues WHERE id=$1`,
    [id],
  );
  const issue = issueResult.rows[0];

  if (issueResult.rows.length === 0) {
    return null;
  }
  const userResult = await db.query(
    `
        SELECT id,name,role FROM users WHERE id=$1`,
    [issue.reporter_id],
  );

  const reporter = userResult.rows[0];
  return {
    id: issue.id,
    title: issue.title,
    description: issue.description,
    type: issue.type,
    status: issue.status,

    reporter: reporter || null,

    created_at: issue.created_at,
    updated_at: issue.updated_at,
  };
};

const updateIssuesIntoDb = async (id: string, payload: IUpdateIssue) => {
  const { title, description, type } = payload;
  const updateUser = await db.query(
    `
        UPDATE issues SET title=COALESCE($1,title),description=COALESCE($2,description),
        type=COALESCE($3,type) WHERE id=$4 
        RETURNING *`,
    [title, description, type, id],
  );
  return updateUser;
};

const deleteIssuesIntoDb = async (id: string) => {
  const issue = await db.query(
    `
    DELETE FROM issues WHERE id = $1
    RETURNING * `,
    [id],
  );
  return issue;
};

export const issueService = {
  createIssuesIntoDb,
  getAllIssuesFromDb,
  getIssuesByIdFromDb,
  updateIssuesIntoDb,
  deleteIssuesIntoDb,
};
