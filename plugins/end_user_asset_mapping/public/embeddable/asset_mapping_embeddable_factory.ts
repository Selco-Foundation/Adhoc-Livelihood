import { IBasePath } from '../../../../src/core/public';
import { EmbeddableFactoryDefinition, IContainer } from '../../../../src/plugins/embeddable/public';
import {
  END_USER_ASSET_MAPPING_EMBEDDABLE,
  END_USER_ASSET_MAPPING_TITLE,
} from './constants';
import { AssetMappingEmbeddable, AssetMappingEmbeddableInput } from './asset_mapping_embeddable';

export class AssetMappingEmbeddableFactory implements EmbeddableFactoryDefinition {
  public readonly type = END_USER_ASSET_MAPPING_EMBEDDABLE;

  constructor(private readonly basePath: IBasePath) {}

  // Must stay true: the dashboard's "Add panel" menu filters on the resolved value of
  // isEditable() as well as canCreateNew(), so returning false hides the panel type
  // from the menu entirely rather than just suppressing an edit action.
  public async isEditable() {
    return true;
  }

  public canCreateNew() {
    return true;
  }

  public getDisplayName() {
    return END_USER_ASSET_MAPPING_TITLE;
  }

  public getIconType() {
    return 'download';
  }

  public async create(initialInput: AssetMappingEmbeddableInput, parent?: IContainer) {
    return new AssetMappingEmbeddable(initialInput, this.basePath, parent);
  }
}
