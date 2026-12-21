import './index.scss';

import { EndUserAssetMappingPlugin } from './plugin';

// This exports static code and TypeScript types,
// as well as, Kibana Platform `plugin()` initializer.
export function plugin() {
  return new EndUserAssetMappingPlugin();
}
export type {
  EndUserAssetMappingPluginSetup,
  EndUserAssetMappingPluginStart,
} from './types';
