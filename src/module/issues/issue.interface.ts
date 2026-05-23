export interface ICreateIssue {
  title: string;
  description: string;
  type: string;
}

export interface IUpdateIssue {
  title?: string;
  description?: string;
  type?: string;
}

export interface IIssueQuery {
  sort?: "newest" | "oldest";
  type?: "bug" | "feature_request";
  status?: "open" | "in_progress" | "resolved";
};

export interface IReporter {
  id: number;
  name: string;
  role: "contributor" | "maintainer";
}
