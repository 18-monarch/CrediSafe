import { levelFromXp } from "./scoring";
import type { LeaderboardEntry, MvpSnapshot, Reward } from "./types";

export const DEMO_USER_ID = "demo-user";

export const defaultRewards: Reward[] = [
  {
    id: "reward-fuel-100",
    title: "₹100 Fuel Voucher",
    description: "Simulated voucher for a future fuel-partner programme.",
    rewardType: "fuel",
    pointsCost: 1000,
    partnerName: "Demo Fuel Partner",
    simulated: true,
  },
  {
    id: "reward-fastag-150",
    title: "₹150 FASTag Cashback",
    description: "Simulated cashback reward for safe-trip consistency.",
    rewardType: "fastag",
    pointsCost: 1500,
    partnerName: "Demo Mobility Partner",
    simulated: true,
  },
  {
    id: "reward-ev-250",
    title: "₹250 EV Charging Credit",
    description: "Simulated charging credit for future EV partnerships.",
    rewardType: "ev",
    pointsCost: 2200,
    partnerName: "Demo Charging Network",
    simulated: true,
  },
];

export const seededLeaderboard: LeaderboardEntry[] = [];

export function createDefaultSnapshot(): MvpSnapshot {
  const profile = {
    id: DEMO_USER_ID,
    fullName: "Mohit Chaudhari",
    city: "Vadodara",
    totalXp: 0,
    rewardPoints: 0,
    level: levelFromXp(0),
    currentStreak: 0,
    bestStreak: 0,
    lastTripDate: null,
  } as const;

  const leaderboard = [...seededLeaderboard, {
    id: DEMO_USER_ID,
    name: profile.fullName,
    city: profile.city,
    totalXp: profile.totalXp,
    level: profile.level,
    rank: 0,
    isCurrentUser: true,
  }]
    .sort((a, b) => b.totalXp - a.totalXp)
    .map((entry, index) => ({ ...entry, rank: index + 1 }));

  return {
    profile,
    vehicles: [
      {
        id: "demo-vehicle",
        registrationNumber: "GJ 06 CS 2026",
        makeModel: "CrediSafe Demo Car",
        vehicleType: "car",
        isPrimary: true,
        verificationStatus: "simulated",
        createdAt: new Date().toISOString(),
      },
    ],
    trips: [],
    rewards: defaultRewards,
    claims: [],
    leaderboard,
    videoAnalyses: [],
    backendMode: "local-demo",
  };
}
