import {navigatorMacOSRequirement} from '../../shared/release-policy.cjs';

export function navigatorMinimumMacOS(version: string): 26 | 27 | null {
        return navigatorMacOSRequirement(version);
}
