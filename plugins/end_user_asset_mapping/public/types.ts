import { EmbeddableSetup, EmbeddableStart } from '../../../src/plugins/embeddable/public';

// eslint-disable-next-line @typescript-eslint/no-empty-interface
export interface EndUserAssetMappingPluginSetup {}
// eslint-disable-next-line @typescript-eslint/no-empty-interface
export interface EndUserAssetMappingPluginStart {}

export interface EndUserAssetMappingSetupDependencies {
  embeddable: EmbeddableSetup;
}

export interface EndUserAssetMappingStartDependencies {
  embeddable: EmbeddableStart;
}
