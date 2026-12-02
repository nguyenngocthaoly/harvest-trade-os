export type Role = "Sales" | "Sourcing" | "Credit" | "QC" | "Ops" | "Finance" | "Management";
export const ROLES: Role[] = ["Sales", "Sourcing", "Credit", "QC", "Ops", "Finance", "Management"];
export const DEFAULT_ROLE: Role = "Ops";
export type Perm = "deal" | "advance.request" | "advance.approve" | "advance.finance" | "qc" | "ready" | "ship" | "invoice" | "ai.decide" | "ai.feedback";
export const PERMS: Record<Perm, Role[]> = {
  deal: ["Sales"], "advance.request": ["Sourcing"], "advance.approve": ["Credit"],
  "advance.finance": ["Finance", "Credit"], qc: ["QC"], ready: ["QC", "Sourcing"],
  ship: ["Ops"], invoice: ["Finance"], "ai.decide": ["Sales", "Sourcing", "Credit", "QC", "Ops", "Finance"],
  "ai.feedback": [...ROLES],
};
export const canAct = (role: Role, permission: Perm) => PERMS[permission].includes(role);