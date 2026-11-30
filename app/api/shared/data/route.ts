import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const user = session.user as any;
  
  // 1. SMART LOOKUP: Find the investor by User ID, Email, or Session data
  let currentInvestor = null;
  
  if (user.role === "investor") {
    // Try finding by email first
    if (user.email) {
      currentInvestor = await prisma.investor.findFirst({
        where: { email: user.email }
      });
    }
    
    // If not found by email, try finding by User relation
    if (!currentInvestor && user.id) {
      currentInvestor = await prisma.investor.findFirst({
        where: { userId: user.id }
      });
    }
  }

  const currentInvestorId = currentInvestor?.id || null;

  try {
    // 2. Fetch Investors
    const investorsRaw = await prisma.investor.findMany({
      where: { status: "active" },
      orderBy: { code: "asc" },
      include: { 
        investments: true, 
        withdrawals: true, 
        profitDistributions: true, // 👈 Using the default name
        loans: { include: { repayments: true } } 
      },
    });

    // 3. Fetch Profit Cycles (Using the exact name from your schema: distributions)
    const cyclesRaw = await prisma.monthlyCycle.findMany({
      orderBy: { cycleStart: "desc" },
      where: { status: "distributed" },
      include: { 
        distributions: true 
      },
    });

    const profits = cyclesRaw.map((c) => {
      const investorCount = c.distributions ? c.distributions.length : 0;
      
      let myProfit = 0;
      
      // 👈 DEBUGGING: If we found the investor, find their share in this cycle
      if (currentInvestorId && c.distributions) {
        const myDistribution = c.distributions.find(
          (pd: any) => pd.investorId === currentInvestorId
        );
        if (myDistribution) {
          myProfit = myDistribution.shareAmount;
        }
      }

      return {
        id: c.id,
        month: new Date(c.cycleStart).toLocaleDateString("en-IN", { month: "long", year: "numeric" }),
        totalCollected: c.totalInterestCollected,
        totalDistributed: c.totalDistributed,
        distributedAt: c.distributedAt,
        investorCount, 
        myProfit,      
      };
    });

    return NextResponse.json({ 
      profits,
      debug: {
        loggedInEmail: user.email,
        loggedInRole: user.role,
        matchedInvestorId: currentInvestorId,
        cycleCount: cyclesRaw.length,
        firstCycleDistributions: cyclesRaw[0]?.distributions?.length || 0
      }
    });

  } catch (error) {
    return NextResponse.json({ error: "Failed to fetch shared data" }, { status: 500 });
  }
}
