import { PluginInitializerContext } from '../../../src/core/server';
import { EndUserAssetMappingPlugin } from './plugin';

//  This exports static code and TypeScript types,
//  as well as, Kibana Platform `plugin()` initializer.

export function plugin(initializerContext: PluginInitializerContext) {
  return new EndUserAssetMappingPlugin(initializerContext);
}

export type {
  EndUserAssetMappingPluginSetup,
  EndUserAssetMappingPluginStart,
} from './types';
