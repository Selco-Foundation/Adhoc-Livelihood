import {
  PluginInitializerContext,
  CoreSetup,
  CoreStart,
  Plugin,
  Logger,
} from '../../../src/core/server';

import { EndUserAssetMappingPluginSetup, EndUserAssetMappingPluginStart } from './types';
import { defineRoutes } from './routes';

export class EndUserAssetMappingPlugin
  implements Plugin<EndUserAssetMappingPluginSetup, EndUserAssetMappingPluginStart>
{
  private readonly logger: Logger;

  constructor(initializerContext: PluginInitializerContext) {
    this.logger = initializerContext.logger.get();
  }

  public setup(core: CoreSetup) {
    this.logger.debug('endUserAssetMapping: Setup');
    const router = core.http.createRouter();

    // Register server side APIs
    defineRoutes(router);

    return {};
  }

  public start(core: CoreStart) {
    this.logger.debug('endUserAssetMapping: Started');
    return {};
  }

  public stop() {}
}
