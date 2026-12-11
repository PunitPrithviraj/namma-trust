import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { enrichLoan } from "@/lib/loan-calculations";

export async function GET(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const q = searchParams.get("q")?.trim() || "";
  const status = searchParams.get("status");

  const where: any = {};
  if (status === "active") where.status = "active";
  if (q) {
    where.OR = [
      { code: { contains: q, mode: "insensitive" } },
      { investor: { name: { contains: q, mode: "insensitive" } } },
    ];
  }

  const loans = await prisma.loan.findMany({
    where,
    include: {
      schedule: { orderBy: { monthNo: "asc" } },
      repayments: true,
      investor: true,
    },
    orderBy: { code: "asc" },
  });

  const enriched = loans.map((l) => enrichLoan(l as any));
  return NextResponse.json(enriched);
}
