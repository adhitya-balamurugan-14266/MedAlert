export interface CatalystUser {
  user_id: string;
  user_type: string;
  email_id: string;
  first_name: string;
  last_name: string;
  time_zone: string;
  role_details?: {
    role_id: string;
    role_name: string;
  };
}

interface CatalystSignUpData {
  first_name?: string;
  last_name: string;
  email_id: string;
  platform_type: 'web';
  redirect_url?: string;
}

interface CatalystAuth {
  init(redirectUrl: string, options?: Record<string, unknown>): void;
  signIn(containerId: string, options?: Record<string, unknown>): void;
  signUp(data: CatalystSignUpData): Promise<{ status: number; content: CatalystUser }>;
  signOut(redirectUrl?: string): void;
  isUserAuthenticated(): Promise<{ content: CatalystUser }>;
  getCurrentUser(): Promise<{ content: CatalystUser }>;
}

// ── DataStore Web SDK types ──────────────────────────────────────────────────

type CatalystDataRow = Record<string, string | number | null | undefined>;

interface CatalystRowRef {
  get(): Promise<{ content: CatalystDataRow }>;
  delete(): Promise<{ content: CatalystDataRow }>;
}

interface CatalystTableRef {
  addRow(rows: CatalystDataRow[]): Promise<{ content: CatalystDataRow[] }>;
  updateRow(rows: Array<Record<string, unknown>>): Promise<{ content: CatalystDataRow[] }>;
  rowId(id: string | number): CatalystRowRef;
  deleteRows(ids: number[]): Promise<{ content: unknown }>;
  getPagedRows(opts?: { next_token?: string; max_rows?: number }): Promise<{
    content: CatalystDataRow[];
    more_records: boolean;
    next_token?: string;
  }>;
}

interface CatalystDataStore {
  tableId(nameOrId: string): CatalystTableRef;
}

interface CatalystZCQL {
  executeQuery(query: string): Promise<{ content: Array<Record<string, CatalystDataRow>> }>;
}

// ── SDK root ─────────────────────────────────────────────────────────────────

interface CatalystSDK {
  auth: CatalystAuth;
  table: CatalystDataStore;
  ZCatalystQL: CatalystZCQL;
}

declare global {
  interface Window {
    catalyst: CatalystSDK;
  }
}
