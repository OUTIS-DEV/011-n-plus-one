export type Owner = {
  id: number;
  name: string;
  email: string;
};

export type TaskCounts = {
  todo: number;
  inProgress: number;
  done: number;
  total: number;
};

export type ProjectSummary = {
  id: number;
  name: string;
  dueOn: string;
  owner: Owner;
  tasks: TaskCounts;
};
