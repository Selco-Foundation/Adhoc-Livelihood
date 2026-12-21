import { CoreSetup, CoreStart, Plugin } from '../../../src/core/public';
import {
  EndUserAssetMappingPluginSetup,
  EndUserAssetMappingPluginStart,
  EndUserAssetMappingSetupDependencies,
  EndUserAssetMappingStartDependencies,
} from './types';
import { END_USER_ASSET_MAPPING_EMBEDDABLE } from './embeddable/constants';
import { AssetMappingEmbeddableFactory } from './embeddable/asset_mapping_embeddable_factory';

export class EndUserAssetMappingPlugin
  implements
    Plugin<
      EndUserAssetMappingPluginSetup,
      EndUserAssetMappingPluginStart,
      EndUserAssetMappingSetupDependencies,
      EndUserAssetMappingStartDependencies
    >
{
  public setup(
    core: CoreSetup,
    plugins: EndUserAssetMappingSetupDependencies
  ): EndUserAssetMappingPluginSetup {
    plugins.embeddable.registerEmbeddableFactory(
      END_USER_ASSET_MAPPING_EMBEDDABLE,
      new AssetMappingEmbeddableFactory(core.http.basePath)
    );

    return {};
  }

  public start(core: CoreStart): EndUserAssetMappingPluginStart {
    return {};
  }

  public stop() {}
}
