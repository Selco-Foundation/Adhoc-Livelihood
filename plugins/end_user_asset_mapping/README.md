# endUserAssetMapping

A Kibana plugin that adds an **End User & Asset Mapping** dashboard panel. The panel
renders a title on the left and a download button on the right; clicking it exports one
CSV row per asset, newest first.

Data is read from `asset-index*`, sorted by `Data.@timestamp` descending. The export
respects the dashboard's current filter pills (including Controls), the query bar and the
time picker.

## Columns

| Column | Source |
| --- | --- |
| Asset ID | `Data.assetId` |
| Asset Name | `Data.name` |
| End User ID | `Data.endUser.pocUserName` |
| End User Name | `Data.endUser.name`, falling back to `Data.endUser.pocName` |
| State | `Data.state` |
| District | `Data.district` |
| Block | `Data.block` |
| Mapped Vendor | `Data.mappedVendorName`, falling back to `Data.vendor.organisationName` |

Values are read from `_source`, so paths carry no `.keyword` suffix — keyword is an
index-time sub-field and the value itself lives at the base path.

## API

`POST /api/end_user_asset_mapping/report` — body `{ filters?, query?, timeRange? }`,
returns `text/csv`.

`GET /api/end_user_asset_mapping/test` — health check.

---

## Development

See the [kibana contributing guide](https://github.com/elastic/kibana/blob/main/CONTRIBUTING.md) for instructions setting up your development environment.

## Scripts

<dl>
  <dt><code>yarn kbn bootstrap</code></dt>
  <dd>Execute this to install node_modules and setup the dependencies in your plugin and in Kibana</dd>

  <dt><code>yarn plugin-helpers build</code></dt>
  <dd>Execute this to create a distributable version of this plugin that can be installed in Kibana</dd>

  <dt><code>yarn plugin-helpers dev --watch</code></dt>
    <dd>Execute this to build your plugin ui browser side so Kibana could pick up when started in development</dd>
</dl>
