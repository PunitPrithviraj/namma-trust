import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const loans = await prisma.loan.findMany({
    include: {
      schedule: { orderBy: { monthNo: "asc" } },
      repayments: true,
    },
  });

  for (const loan of loans) {
    const last = loan.schedule[loan.schedule.length - 1];
    const outstanding = last
      ? Math.max(0, Number(last.closingPrincipal))
      : Number(loan.principalAmount);

    if ((loan as any).outstandingAmount !== undefined) {
      await prisma.loan.update({
        where: { id: loan.id },
        data: { outstandingAmount: outstanding } as any,
      });
    }
    console.log(`✅ ${loan.code}: ₹${outstanding}`);
  }
}

main().finally(() => prisma.$disconnect());
