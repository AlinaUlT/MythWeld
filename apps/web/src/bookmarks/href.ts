// CONT-56: the address of a rule's window on the Quick rules page.

import { ruleHref } from '../quickRules/topics';
import { paths } from '../shell/routes';

export const quickRulesRuleHref = (topic: string, id: string): string =>
  `${paths.quickRules}${ruleHref(topic, id)}`;
