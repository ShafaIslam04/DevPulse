
import { createRequire } from 'module';
const require = createRequire(import.meta.url);


// src/config/index.ts
import dotenv from "dotenv";
import path from "path";
dotenv.config({
  path: path.join(process.cwd(), ".env")
});
var config = {
  connection_string: process.env.CONNECTIONSTRING,
  port: process.env.PORT,
  secret: process.env.SECRET
};
var config_default = config;

// src/db/index.ts
import { Pool } from "pg";
var pool = new Pool({
  connectionString: config_default.connection_string
});
var initDb = async () => {
  try {
    await pool.query(`
        CREATE TABLE IF NOT EXISTS users(
        id SERIAL PRIMARY KEY,
        name VARCHAR(100) NOT NULL,
        email VARCHAR(255) UNIQUE NOT NULL,
        password TEXT NOT NULL,
        role VARCHAR(20) DEFAULT 'contributor'
        CHECK(role IN ('contributor','maintainer')),
        created_at TIMESTAMP DEFAULT NOW(),
        updated_at TIMESTAMP DEFAULT NOW()
        )
        `);
    await pool.query(`
         CREATE TABLE IF NOT EXISTS issues(
         id SERIAL PRIMARY KEY,
         title VARCHAR(150) NOT NULL,
         description TEXT NOT NULL CHECK (LENGTH(description) >= 20),
         type VARCHAR(20) NOT NULL CHECK(type IN ('bug','feature_request')),
         status VARCHAR(20) DEFAULT 'open' CHECK(status IN('open','in_progress','resolved')),
         reporter_id INT NOT NULL,
          created_at TIMESTAMP DEFAULT NOW(),
          updated_at TIMESTAMP DEFAULT NOW()
        )
            `);
    console.log("Database Created Successfully");
  } catch (error) {
    console.log(error);
  }
};

// src/app.ts
import express from "express";
import cors from "cors";

// src/module/auth/auth.route.ts
import { Router } from "express";

// src/module/auth/auth.service.ts
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";

// src/db/query.ts
var db = {
  query: (text, params = []) => pool.query(text, params)
};

// src/module/auth/auth.service.ts
var signUpIntoDb = async (payload) => {
  const { name, email, password, role } = payload;
  const hashPass = await bcrypt.hash(password, 10);
  const result = await db.query(
    `
    INSERT INTO users(name,email,password,role) VALUES 
    ($1,$2,$3,COALESCE($4,'contributor'))
    RETURNING * `,
    [name, email, hashPass, role]
  );
  return result;
};
var verifyLogIn = async (payload) => {
  const { email, password } = payload;
  const userData = await db.query(`SELECT * FROM users WHERE email=$1 `, [
    email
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
    role: user.role
  };
  const accessToken = jwt.sign(jwtPayload, config_default.secret, {
    expiresIn: "1d"
  });
  return {
    token: accessToken,
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      created_at: user.created_at,
      updated_at: user.updated_at
    }
  };
};
var authService = {
  signUpIntoDb,
  verifyLogIn
};

// src/utility/response.ts
var sendSuccess = (res, statusCode, message, data) => {
  const responseData = {
    success: true
  };
  if (message !== void 0 && message !== null) {
    responseData.message = message;
  }
  if (data !== void 0) {
    responseData.data = data;
  }
  return res.status(statusCode).json(responseData);
};
var sendError = (res, statusCode, message, errors) => {
  return res.status(statusCode).json({
    success: false,
    message,
    errors
  });
};

// src/module/auth/auth.validation.ts
var validateSignup = (payload) => {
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
var validateLogin = (payload) => {
  const { email, password } = payload;
  if (!email || !password) {
    return "Email and password are required";
  }
  return null;
};

// src/module/auth/auth.controller.ts
var signUp = async (req, res, next) => {
  try {
    const vaidationError = validateSignup(req.body);
    if (vaidationError) {
      return sendError(res, 400, vaidationError);
    }
    const result = await authService.signUpIntoDb(req.body);
    const { password, ...safeUser } = result.rows[0];
    return sendSuccess(res, 201, "User registered successfully", safeUser);
  } catch (error) {
    next(error);
  }
};
var logIn = async (req, res, next) => {
  try {
    const validateLogIn = validateLogin(req.body);
    if (validateLogIn) {
      return sendError(res, 400, validateLogIn);
    }
    const result = await authService.verifyLogIn(req.body);
    return sendSuccess(res, 200, "Login successful", result);
  } catch (error) {
    next(error);
  }
};
var authController = {
  signUp,
  logIn
};

// src/module/auth/auth.route.ts
var route = Router();
route.post("/signup", authController.signUp);
route.post("/login", authController.logIn);
var authRouter = route;

// src/module/issues/issues.route.ts
import { Router as Router2 } from "express";

// src/module/issues/issues.service.ts
import "jsonwebtoken";
var createIssuesIntoDb = async (payload, reporter_id) => {
  const { title, description, type } = payload;
  const result = await db.query(
    `
        INSERT INTO issues(title,description,type,reporter_id)
        VALUES($1,$2,$3,$4) 
        RETURNING *`,
    [title, description, type, reporter_id]
  );
  return result;
};
var getAllIssuesFromDb = async (query) => {
  const { sort = "newest", type, status } = query;
  let sql = `SELECT * FROM issues WHERE 1=1`;
  const values = [];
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
  sql += sort === "oldest" ? ` ORDER BY created_at ASC` : ` ORDER BY created_at DESC`;
  const issuesResult = await db.query(sql, values);
  const issues = issuesResult.rows;
  const reporterIds = [...new Set(issues.map((i) => i.reporter_id))];
  let reporters = [];
  if (reporterIds.length > 0) {
    const usersResult = await db.query(
      `SELECT id, name, role FROM users WHERE id = ANY($1)`,
      [reporterIds]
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
      updated_at: issue.updated_at
    };
  });
  return finalData;
};
var getIssuesByIdFromDb = async (id) => {
  const issueResult = await db.query(
    `
    SELECT * FROM issues WHERE id=$1`,
    [id]
  );
  const issue = issueResult.rows[0];
  if (issueResult.rows.length === 0) {
    return null;
  }
  const userResult = await db.query(
    `
        SELECT id,name,role FROM users WHERE id=$1`,
    [issue.reporter_id]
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
    updated_at: issue.updated_at
  };
};
var updateIssuesIntoDb = async (id, payload) => {
  const { title, description, type } = payload;
  const updateUser = await db.query(
    `
        UPDATE issues SET title=COALESCE($1,title),description=COALESCE($2,description),
        type=COALESCE($3,type) WHERE id=$4 
        RETURNING *`,
    [title, description, type, id]
  );
  return updateUser;
};
var deleteIssuesIntoDb = async (id) => {
  const issue = await db.query(
    `
    DELETE FROM issues WHERE id = $1
    RETURNING * `,
    [id]
  );
  return issue;
};
var issueService = {
  createIssuesIntoDb,
  getAllIssuesFromDb,
  getIssuesByIdFromDb,
  updateIssuesIntoDb,
  deleteIssuesIntoDb
};

// src/module/issues/issues.validation.ts
var validateCreateIssue = (payload) => {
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
var validateUpdateIssue = (payload) => {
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

// src/module/issues/issues.controller.ts
var createIssues = async (req, res, next) => {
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
var getAllIssues = async (req, res, next) => {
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
var getIssuesById = async (req, res, next) => {
  try {
    const { id } = req.params;
    const result = await issueService.getIssuesByIdFromDb(id);
    if (!result) {
      return sendError(res, 404, "Issue not found!");
    }
    return sendSuccess(res, 200, null, result);
  } catch (error) {
    next(error);
  }
};
var updateIssues = async (req, res, next) => {
  const { id } = req.params;
  const { title, description, type } = req.body;
  try {
    const validateUpdate = validateUpdateIssue(req.body);
    if (validateUpdate) {
      return sendError(res, 400, validateUpdate);
    }
    const result = await issueService.updateIssuesIntoDb(
      id,
      req.body
    );
    if (result.rows.length === 0) {
      return sendError(res, 404, "Issue not found");
    }
    return sendSuccess(res, 200, "Issue updated successfully", result.rows[0]);
  } catch (error) {
    next(error);
  }
};
var deleteIssues = async (req, res, next) => {
  const { id } = req.params;
  try {
    const result = await issueService.deleteIssuesIntoDb(id);
    if (result.rowCount === 0) {
      return sendError(res, 404, "Issue not found!");
    }
    return sendSuccess(res, 200, "Issue deleted successfully");
  } catch (error) {
    next(error);
  }
};
var issueController = {
  createIssues,
  getAllIssues,
  getIssuesById,
  updateIssues,
  deleteIssues
};

// src/types/index.ts
var USER_ROLE = {
  contributor: "contributor",
  maintainer: "maintainer"
};

// src/middleware/auth.middleware.ts
import jwt3 from "jsonwebtoken";
var auth = (...roles) => {
  return async (req, res, next) => {
    try {
      const token = req.headers.authorization;
      if (!token) {
        return sendError(res, 401, "Unauthorized Access!");
      }
      const decoded = jwt3.verify(
        token,
        config_default.secret
      );
      const user = await db.query(
        `
            SELECT * FROM users WHERE email=$1`,
        [decoded.email]
      );
      if (user.rows.length === 0) {
        return sendError(res, 404, "User Not Found");
      }
      if (roles.length && !roles.includes(user.rows[0].role)) {
        return sendError(res, 403, "Forbidden");
      }
      req.user = decoded;
      return next();
    } catch (error) {
      return next(error);
    }
  };
};
var auth_middleware_default = auth;

// src/middleware/issueAccess.middleware.ts
var issueAccess = () => {
  return async (req, res, next) => {
    try {
      const { id } = req.params;
      const user = req.user;
      const issueResult = await db.query(`SELECT * FROM issues WHERE id=$1`, [
        id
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
var issueAccess_middleware_default = issueAccess;

// src/module/issues/issues.route.ts
var route2 = Router2();
route2.post(
  "/",
  auth_middleware_default(USER_ROLE.contributor, USER_ROLE.maintainer),
  issueController.createIssues
);
route2.get("/", issueController.getAllIssues);
route2.get("/:id", issueController.getIssuesById);
route2.patch("/:id", auth_middleware_default(), issueAccess_middleware_default(), issueController.updateIssues);
route2.delete("/:id", auth_middleware_default(USER_ROLE.maintainer), issueController.deleteIssues);
var issueRoute = route2;

// src/middleware/globalErrorHandler.ts
var globalErrorHandler = (err, req, res, next) => {
  console.error(err);
  return res.status(500).json({
    success: false,
    message: err.message || "Internal Server Error"
  });
};
var globalErrorHandler_default = globalErrorHandler;

// src/app.ts
var app = express();
app.use(express.json());
app.use(express.text());
app.use(express.urlencoded({ extended: true }));
var corsOptions = {
  origin: "http://localhost:3000",
  methods: ["GET", "POST", "PATCH", "DELETE"],
  credentials: true
};
app.use(cors(corsOptions));
app.get("/", (req, res) => {
  res.status(200).json({
    message: "Welcome to DevPulse"
  });
});
app.use("/api/auth", authRouter);
app.use("/api/issues", issueRoute);
app.use(globalErrorHandler_default);
var app_default = app;

// src/server.ts
var main = () => {
  initDb();
  app_default.listen(config_default.port, () => {
    console.log(`Example app listening on port ${config_default.port}`);
  });
};
main();
//# sourceMappingURL=server.js.map