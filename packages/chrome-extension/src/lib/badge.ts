import type { RiskLevel } from 'homograph-guard';

export interface BadgeState {
  text: string;
  color: string;
  title: string;
}

const SAFE: BadgeState = { text: '', color: '#16a34a', title: 'Homograph Guard: this domain looks safe' };
const IDN: BadgeState = {
  text: '!',
  color: '#f59e0b',
  title: 'Homograph Guard: internationalized or suspicious domain - review it',
};
const DANGER: BadgeState = {
  text: '!!',
  color: '#ef4444',
  title: 'Homograph Guard: likely homograph attack - review before entering credentials',
};
const ALLOWLISTED: BadgeState = {
  text: '',
  color: '#16a34a',
  title: 'Homograph Guard: this domain is in your trusted allowlist',
};

/**
 * Maps an inspection risk level (and allowlist status) onto the action
 * badge shown on the toolbar icon: clear/green for safe, amber "!" for
 * medium/low-risk IDNs, red "!!" for high-risk homograph attacks.
 */
export function getBadgeState(riskLevel: RiskLevel, isAllowlisted = false): BadgeState {
  if (isAllowlisted) return ALLOWLISTED;

  switch (riskLevel) {
    case 'high':
      return DANGER;
    case 'medium':
    case 'low':
      return IDN;
    default:
      return SAFE;
  }
}
