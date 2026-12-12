export type RoleName =
  | "system_admin"
  | "city_engineer"
  | "ward_engineer"
  | "field_crew";

export interface UserProfile {
  id: string;
  employee_id: string;
  email: string;
  full_name: string;
  role: RoleName;
  role_label: string;
  assigned_ward_id: string | null;
  assigned_team_id: string | null;
  is_active: boolean;
  is_demo: boolean;
  default_route: string;
  permissions: string[];
  last_login_at: string | null;
}

export interface AuthSessionResponse {
  access_token: string;
  token_type: string;
  expires_at: string;
  redirect_to: string;
  user: UserProfile;
}

export interface DemoAccountInfo {
  role: RoleName;
  role_label: string;
  employee_id: string;
  email: string;
  full_name: string;
  scope_summary: string;
  default_route: string;
  is_simulated_demo: boolean;
}

export interface DemoAccountsResponse {
  demo_enabled: boolean;
  notice: string;
  accounts: DemoAccountInfo[];
}

export interface ForgotPasswordResponse {
  message: string;
  simulated_reset_token: string | null;
}

export interface UsersListResponse {
  count: number;
  users: UserProfile[];
}
