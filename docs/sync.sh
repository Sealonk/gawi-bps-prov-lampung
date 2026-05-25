#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
INPUT_DIR="${SCRIPT_DIR}/input"
OUTPUT_DIR="${SCRIPT_DIR}/output"
ENV_FILE="${SCRIPT_DIR}/../backend/.env"

# Step 1: Extract CSVs from JSON
echo "=== Extracting CSVs from JSON ==="
JSON_FILE=$(ls "${INPUT_DIR}"/*.json 2>/dev/null | head -1)
if [[ -z "${JSON_FILE}" ]]; then
  echo "ERROR: No JSON file found in ${INPUT_DIR}"
  exit 1
fi
php "${SCRIPT_DIR}/rules/extract_from_json.php" --input "${JSON_FILE}" --output "${OUTPUT_DIR}"

echo ""

# Step 2: Import CSVs to database
echo "=== Importing CSVs to database ==="
ARGS=(--dir "${OUTPUT_DIR}" --disable-fk)
if [[ -f "${ENV_FILE}" ]]; then
  ARGS+=(--env "${ENV_FILE}")
fi

php "${SCRIPT_DIR}/rules/sync_to_db.php" "${ARGS[@]}" "$@"

echo ""
echo "✅ Done. Full pipeline complete."
