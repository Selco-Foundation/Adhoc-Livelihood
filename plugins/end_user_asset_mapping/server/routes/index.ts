import { schema } from '@kbn/config-schema';
import dateMath from '@kbn/datemath';
import { buildEsQuery } from '@kbn/es-query';
import { IRouter } from '../../../../src/core/server';

const ASSET_INDEX = 'asset-index*';

// The dashboard time picker filters on the data view's time field, `Data.@timestamp`
// (the time the asset was last synced into the index).
const TIME_FIELD = 'Data.@timestamp';

// Newest first. `unmapped_type` keeps the sort from erroring on any index the wildcard
// resolves to that has not had the field mapped yet.
const SORT: Array<Record<string, any>> = [
  { [TIME_FIELD]: { order: 'desc', unmapped_type: 'date' } },
];

// Walks a dotted path through _source, flattening arrays at every level, so a field that
// arrives as an array instead of a scalar is still exported rather than dropped.
function collect(value: any, segments: string[]): any[] {
  if (value === null || value === undefined) {
    return [];
  }
  if (Array.isArray(value)) {
    return value.flatMap((item) => collect(item, segments));
  }
  if (segments.length === 0) {
    return [value];
  }
  if (typeof value !== 'object') {
    return [];
  }
  const [head, ...rest] = segments;
  return collect(value[head], rest);
}

// Paths are the mapping field names with the `.keyword` sub-field dropped: keyword is an
// index-time sub-field, the value itself lives at the base path in _source.
function pick(source: Record<string, any>, path: string): string {
  return collect(source, path.split('.'))
    .filter((value) => value !== null && value !== undefined && value !== '')
    .join('; ');
}

// Returns the first path that holds a value, for fields that are populated under
// different names depending on how the asset was created.
function pickAny(source: Record<string, any>, ...paths: string[]): string {
  for (const path of paths) {
    const value = pick(source, path);
    if (value !== '') {
      return value;
    }
  }
  return '';
}

interface CsvColumn {
  header: string;
  value: (source: Record<string, any>) => string;
}

const COLUMNS: CsvColumn[] = [
  { header: 'Asset ID', value: (s) => pick(s, 'Data.assetId') },
  { header: 'Asset Name', value: (s) => pick(s, 'Data.name') },
  { header: 'End User ID', value: (s) => pick(s, 'Data.endUser.pocUserName') },
  {
    header: 'End User Name',
    value: (s) => pickAny(s, 'Data.endUser.name', 'Data.endUser.pocName'),
  },
  { header: 'State', value: (s) => pick(s, 'Data.state') },
  { header: 'District', value: (s) => pick(s, 'Data.district') },
  { header: 'Block', value: (s) => pick(s, 'Data.block') },
  {
    header: 'Mapped Vendor',
    value: (s) => pickAny(s, 'Data.mappedVendorName', 'Data.vendor.organisationName'),
  },
];

function escapeCsvValue(value: string | number): string {
  const stringValue = String(value ?? '');
  if (/["\r\n,]/.test(stringValue)) {
    return `"${stringValue.replace(/"/g, '""')}"`;
  }
  return stringValue;
}

function toCsv(sources: Array<Record<string, any>>): string {
  const header = COLUMNS.map((column) => escapeCsvValue(column.header)).join(',');
  const lines = sources.map((source) =>
    COLUMNS.map((column) => escapeCsvValue(column.value(source))).join(',')
  );
  // Excel only detects UTF-8 in a CSV when it starts with a byte order mark.
  return `﻿${[header, ...lines].join('\n')}`;
}

const PAGE_SIZE = 1000;

// Translates the dashboard's own state - filter pills (which is what Controls emit),
// the KQL/Lucene bar and the time picker - into a single Elasticsearch query, so the
// export matches exactly what the dashboard is displaying.
function buildDashboardQuery({
  filters,
  query,
  timeRange,
}: {
  filters?: any[];
  query?: any;
  timeRange?: { from: string; to: string };
}): Record<string, any> {
  const esQuery = buildEsQuery(undefined, query ? [query] : [], filters ?? []);

  if (!timeRange) {
    return esQuery;
  }

  const from = dateMath.parse(timeRange.from);
  const to = dateMath.parse(timeRange.to, { roundUp: true });

  if (!from && !to) {
    return esQuery;
  }

  return {
    bool: {
      must: [esQuery],
      filter: [
        {
          range: {
            [TIME_FIELD]: {
              ...(from ? { gte: from.toISOString() } : {}),
              ...(to ? { lte: to.toISOString() } : {}),
              format: 'strict_date_optional_time',
            },
          },
        },
      ],
    },
  };
}

function isIndexNotFoundError(error: any): boolean {
  return error?.meta?.body?.error?.type === 'index_not_found_exception';
}

const SCROLL_KEEP_ALIVE = '1m';

// Scroll (not point-in-time) is deliberate: the initial scroll request is an ordinary
// search, so Elasticsearch silently narrows the index wildcard to the indices the
// current user is authorised for. Opening a PIT instead requires privileges on every
// index the wildcard resolves to, which fails for state-scoped roles.
//
// The scroll carries its sort across batches, so the concatenated result is globally
// ordered by `Data.@timestamp` descending - not merely ordered within each batch.
async function fetchAllHits(
  esClient: any,
  index: string,
  query: Record<string, any>
): Promise<Array<Record<string, any>>> {
  const allHits: Array<Record<string, any>> = [];

  let result;
  try {
    result = await esClient.search<Record<string, any>>({
      index,
      size: PAGE_SIZE,
      query,
      scroll: SCROLL_KEEP_ALIVE,
      ignore_unavailable: true,
      sort: SORT,
    });
  } catch (error) {
    if (isIndexNotFoundError(error)) {
      return [];
    }
    throw error;
  }

  let scrollId: string | undefined = result._scroll_id;

  try {
    // `size` is per shard when scrolling, so a batch may hold more or fewer than
    // PAGE_SIZE hits. An empty batch is the only reliable end-of-scroll signal.
    while (result.hits.hits.length > 0) {
      allHits.push(...result.hits.hits);

      result = await esClient.scroll({
        scroll_id: scrollId,
        scroll: SCROLL_KEEP_ALIVE,
      });
      scrollId = result._scroll_id ?? scrollId;
    }
  } finally {
    if (scrollId) {
      try {
        await esClient.clearScroll({ scroll_id: scrollId });
      } catch (error) {
        // A scroll that already expired cannot be cleared; nothing to recover here.
      }
    }
  }

  return allHits;
}

export function defineRoutes(router: IRouter) {
  router.get(
    {
      path: '/api/end_user_asset_mapping/test',
      validate: false,
    },
    async (context, request, response) => {
      return response.ok({
        body: {
          message: 'End User & Asset Mapping plugin is working',
          authenticated: request.auth.isAuthenticated,
        },
      });
    }
  );

  router.post(
    {
      path: '/api/end_user_asset_mapping/report',
      validate: {
        // The dashboard's filter/query objects are Kibana-owned shapes that carry their
        // own DSL, so they are accepted as-is and normalised by buildEsQuery.
        body: schema.object({
          filters: schema.maybe(schema.arrayOf(schema.any())),
          query: schema.maybe(schema.any()),
          timeRange: schema.maybe(
            schema.object({
              from: schema.string(),
              to: schema.string(),
            })
          ),
        }),
      },
    },
    async (context, request, response) => {
      const esClient = (await context.core).elasticsearch.client.asCurrentUser;
      const query = buildDashboardQuery(request.body);

      let hits: Array<Record<string, any>>;
      try {
        hits = await fetchAllHits(esClient, ASSET_INDEX, query);
      } catch (error) {
        return response.customError({
          statusCode: error?.meta?.statusCode || 500,
          body: { message: error?.message || 'Failed to fetch asset mapping data' },
        });
      }

      const csv = toCsv(hits.map((hit) => hit._source || {}));

      return response.ok({
        body: csv,
        headers: {
          'content-type': 'text/csv; charset=utf-8',
          'content-disposition': 'attachment; filename="end-user-asset-mapping.csv"',
        },
      });
    }
  );
}
