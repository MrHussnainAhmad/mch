import type { Plan } from '@/lib/types';

export function isCustomPlan(plan: Pick<Plan, 'cpu' | 'ram' | 'storage'>): boolean {
  return Number(plan.cpu) === 0 || Number(plan.ram) === 0 || Number(plan.storage) === 0;
}

export function cpuLabel(plan: Pick<Plan, 'cpu'>): string {
  return Number(plan.cpu) === 0 ? 'Custom CPU' : `${plan.cpu} vCPU`;
}

export function ramLabel(plan: Pick<Plan, 'ram'>): string {
  return Number(plan.ram) === 0 ? 'Custom RAM' : `${plan.ram} GB RAM`;
}

export function storageLabel(plan: Pick<Plan, 'storage'>): string {
  return Number(plan.storage) === 0 ? 'Custom Storage' : `${plan.storage} GB Storage`;
}

