url='http://localhost:9200/mex-invenio-mexrecords-records/_search'

series=$(curl -fsS "$url" -H 'Content-Type: application/json' -d '{
  "size": 100,
  "_source": ["id", "custom_fields.mex:identifier"],
  "query": {"term": {"metadata.resource_type.id": "resourceseries"}}
}' | jq -c '[.hits.hits[] | {
  doc: ._id,
  id: (._source.id // ._id),
  identifier: ._source.custom_fields["mex:identifier"]
} | select(.identifier != null)]')

jq -nc --argjson series "$series" '{
  size: 100,
  _source: ["id", "custom_fields.mex:inSeries"],
  query: {bool: {should: [
    {terms: {"custom_fields.mex:inSeries": ($series | map(.identifier))}},
    {terms: {"custom_fields.mex:inSeries.keyword": ($series | map(.identifier))}}
  ], minimum_should_match: 1}}
}' |
curl -fsS "$url" -H 'Content-Type: application/json' --data-binary @- |
jq --argjson series "$series" '
  first(
    .hits.hits[] as $record
    | ($record._source.custom_fields["mex:inSeries"] | if type == "array" then .[] else . end) as $ref
    | $series[]
    | select(.identifier == $ref and .doc != $record._id)
    | {
        source_record_id: ($record._source.id // $record._id),
        shared_mex_identifier: $ref,
        series_record_id: .id
      }
  ) // "No pair found in the returned results."
'