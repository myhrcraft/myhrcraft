// Pure checks on what the gateway reports. A forged or altered callback must fail every path here.

export interface GatewayValidation {
  status?: string;
  tran_id?: string;
  amount?: string;
  currency_type?: string;
  currency_amount?: string;
  bank_tran_id?: string;
  risk_level?: string | number;
}

export type ValidationOutcome = "paid" | "review" | "rejected";

export function assessValidation(order: { tranId: string; amount: number }, result: GatewayValidation | null): ValidationOutcome {
  if (!result) return "rejected";
  if (result.status !== "VALID" && result.status !== "VALIDATED") return "rejected";
  if (result.tran_id !== order.tranId) return "rejected";
  if (result.currency_type !== "BDT") return "rejected";
  if (Math.abs(Number(result.currency_amount ?? result.amount) - order.amount) > 0.01) return "rejected";
  if (Number(result.risk_level) === 1) return "review";
  return "paid";
}
