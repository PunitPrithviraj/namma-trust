import { Loan, LoanSchedule, Repayment, Investor } from "@prisma/client";

type LoanFull = Loan & {
  schedule: LoanSchedule[];
  repayments: Repayment[];
  investor: Investor;
};

export function calculateOutstanding(loan: LoanFull): number {
  const schedule = [...loan.schedule].sort((a, b) => a.monthNo - b.monthNo);
  const last = schedule[schedule.length - 1];
  if (!last) return Number(loan.principalAmount);
  return Math.max(0, Number(last.closingPrincipal));
}

export function calculateTotalRepaid(loan: LoanFull): number {
  const fromSchedule = loan.schedule
    .filter((s) => s.status === "paid")
    .reduce(
      (sum, s) =>
        sum +
        Number(s.interestAmount) +
        Number(s.termAmount) +
        Number(s.extra1000) +
        Number(s.extraRepayment),
      0
    );

  const fromRepayments = loan.repayments.reduce(
    (sum, r) => sum + Number(r.amountPaid),
    0
  );

  return fromSchedule + fromRepayments;
}

export function calculateNextDueDate(loan: LoanFull): string | null {
  const pending = [...loan.schedule]
    .filter((s) => s.status === "pending")
    .sort((a, b) => a.monthNo - b.monthNo);
  return pending[0]?.dueDate ? pending[0].dueDate.toISOString() : null;
}

export function enrichLoan(loan: LoanFull) {
  const totalRepaid = calculateTotalRepaid(loan);
  const outstandingPrincipal = calculateOutstanding(loan);
  const nextDueDate = calculateNextDueDate(loan);

  const durationMonths =
    (loan as any).loanTerm ?? (loan as any).durationMonths ?? loan.schedule.length;
  const monthlyInstallment =
    (loan as any).termAmount ?? (loan as any).monthlyInstallment ?? 0;

  return {
    id: loan.id,
    code: loan.code,
    status: loan.status,
    startDate: loan.startDate,
    investor: loan.investor,
    principalAmount: Number(loan.principalAmount),
    interestRate: Number(loan.interestRate),
    durationMonths,
    monthlyInstallment: Number(monthlyInstallment),
    totalRepaid,
    outstandingPrincipal,
    nextDueDate,
  };
}
