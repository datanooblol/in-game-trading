export interface CustomerAccount {
  customer_id: string;
  username: string;
  password: string;
  created_at: string;
}

export interface CustomerSession {
  customer_id: string;
  username: string;
}
