import { inspectDomain, type InspectDomainResult, type RiskLevel } from './inspect.js';
import { checkDomainAge, type CheckDomainAgeOptions, type CheckDomainAgeResult } from './rdap.js';

export interface AnalyzeUrlOptions extends CheckDomainAgeOptions {
  checkAge?: boolean;
}

export interface AnalyzeUrlResult extends InspectDomainResult {
  age: CheckDomainAgeResult | null;
  finalRiskLevel: RiskLevel;
  finalReasons: string[];
}

const RISK_ORDER: RiskLevel[] = ['safe', 'low', 'medium', 'high'];

function escalate(current: RiskLevel, next: RiskLevel): RiskLevel {
  return RISK_ORDER.indexOf(next) > RISK_ORDER.indexOf(current) ? next : current;
}

/**
 * Combines inspectDomain()'s script/confusable/brand heuristics with an
 * optional RDAP domain-age lookup into a single risk verdict. A newly
 * registered domain raises (but never lowers) the risk level produced by
 * inspectDomain().
 */
export async function analyzeUrl(
  input: string,
  options: AnalyzeUrlOptions = {}
): Promise<AnalyzeUrlResult> {
  const { checkAge = false, ...rdapOptions } = options;
  const inspection = inspectDomain(input);

  let age: CheckDomainAgeResult | null = null;
  let finalRiskLevel = inspection.riskLevel;
  const finalReasons = [...inspection.reasons];

  if (checkAge) {
    age = await checkDomainAge(inspection.unicode || inspection.hostname, rdapOptions);

    if (age.ok && age.isNewlyRegistered) {
      finalRiskLevel = escalate(finalRiskLevel, 'high');
      finalReasons.push(`domain was registered only ${age.ageDays} day(s) ago (newly registered)`);
    } else if (age.ok && age.isRecent) {
      finalRiskLevel = escalate(finalRiskLevel, 'medium');
      finalReasons.push(`domain was registered ${age.ageDays} day(s) ago (recently registered)`);
    }
  }

  return {
    ...inspection,
    age,
    finalRiskLevel,
    finalReasons,
  };
}
