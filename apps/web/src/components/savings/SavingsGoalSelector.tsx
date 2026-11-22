"use client";

import { useState, type ReactNode } from "react";
import { SavingsAccountLogo } from "@/components/savings/SavingsAccountLogo";
import type { SavingsLogoFit, SavingsLogoScale } from "@app/types";

type SavingsGoalOption = {
  id: number;
  name: string;
  logoMimeType?: string | null;
  logoFit?: SavingsLogoFit;
  logoScale?: SavingsLogoScale;
};

export function SavingsGoalSelector({
  goals,
  cards,
}: {
  goals: SavingsGoalOption[];
  cards: ReactNode[];
}) {
  const [selectedId, setSelectedId] = useState(goals[0]?.id ?? 0);
  const selectedIndex = Math.max(
    0,
    goals.findIndex((goal) => goal.id === selectedId),
  );
  const selectedGoal = goals[selectedIndex];

  if (!selectedGoal) return null;

  return (
    <div className="savings-goal-selector">
      {goals.length > 1 && (
        <label className="savings-goal-selector-label">
          Choose a savings goal
          <span className="savings-goal-selector-control">
            <select
              value={selectedGoal.id}
              onChange={(event) =>
                setSelectedId(Number(event.currentTarget.value))
              }
              aria-label="Choose a savings goal"
            >
              {goals.map((goal) => (
                <option key={goal.id} value={goal.id}>
                  {goal.name}
                </option>
              ))}
            </select>
            <span className="savings-goal-selector-value" aria-hidden="true">
              <SavingsAccountLogo
                accountId={selectedGoal.id}
                name={selectedGoal.name}
                hasLogo={Boolean(selectedGoal.logoMimeType)}
                fit={selectedGoal.logoFit ?? "contain"}
                scale={selectedGoal.logoScale ?? "normal"}
                size="small"
              />
              <span>{selectedGoal.name}</span>
            </span>
            <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path
                d="m6 9 6 6 6-6"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </span>
        </label>
      )}
      {cards[selectedIndex]}
    </div>
  );
}
