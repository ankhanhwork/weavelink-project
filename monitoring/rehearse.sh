#!/usr/bin/env bash
# Breaks the isolated target on purpose and checks that the alerts notice it, then notice the recovery.
# Usage: monitoring/rehearse.sh database|slow|stopped <run-id>
# Takes 1.5 to 3 minutes: each alert must hold for 15 to 30 s before it fires.
set -euo pipefail
cd "$(dirname "$0")/.."
export MSYS_NO_PATHCONV=1 # keep Git Bash from rewriting container paths
scenario=$1 run=$2
compose() { docker compose -f monitoring/docker-compose.yml -f monitoring/docker-compose.load.yml --profile load "$@"; }
query() { curl -s --max-time 4 --get http://localhost:9090/api/v1/query --data-urlencode "query=$1" | python -c '
import json, sys
rows = json.load(sys.stdin)["data"]["result"]
print(" ".join(sorted(r["metric"].get("alertname", "") + ("/" if "alertname" in r["metric"] else "") + r["metric"].get("service", "") + ("" if "alertname" in r["metric"] else "=%.3g" % float(r["value"][1])) for r in rows)) or "-")'; }
firing() { query 'ALERTS{alertstate="firing"}'; }

case $scenario in
  database) expected="SustainedErrors/staff SustainedErrors/storefront Unavailable/staff Unavailable/storefront"
            break_it() { compose stop -t 2 db; }; fix_it() { compose start db; } ;;
  slow)     expected="ElevatedP95/staff ElevatedP95/storefront"
            # Holds a lock on tables that both apps read, 0.9 s out of every second, so queries wait but still succeed.
            break_it() { compose exec -d db sh -c 'touch /tmp/slow; while [ -e /tmp/slow ]; do psql -q -U postgres -c "begin" -c "lock table app_private.sessions, app_private.products in access exclusive mode" -c "select pg_sleep(0.9)" -c "commit"; sleep 0.1; done'; }
            fix_it() { compose exec -T db rm -f /tmp/slow; } ;;
  stopped)  expected="Unavailable/storefront"
            break_it() { compose stop -t 2 storefront; }; fix_it() { compose start storefront; } ;;
  *) echo "Unknown scenario: $scenario" >&2; exit 2 ;;
esac

say() { echo "$(date -u +%H:%M:%SZ) $*"; }
sample() { say "ready[$(query weavelink_ready)] errors[$(query 'service:http_errors:ratio_rate30s')] p95_s[$(query 'service:http_latency_seconds:p95_rate30s')] firing[$(firing)]"; }
# wait_for <seconds> <alerts>: until exactly these alerts fire.
wait_for() {
  local end=$((SECONDS + $1))
  while [ $SECONDS -lt $end ]; do sample; [ "$(firing)" = "$2" ] && return 0; sleep 4; done
  return 1
}

[ "$(firing)" = "-" ] || { echo "Alerts are already firing: $(firing)" >&2; exit 1; }
compose exec -T db sh /seed/staff-session.sh
users=()
finish() { [ ${#users[@]} -eq 0 ] || docker rm -f "${users[@]}" >/dev/null; fix_it >/dev/null 2>&1 || true; }
trap finish EXIT
for target in storefront staff; do
  users+=("$(TARGET=$target VUS=3 DURATION=5m REHEARSAL=1 TESTID="$run-$target" compose run -d --rm k6 2>/dev/null | tail -1)")
done

say "START $run scenario=$scenario"
for _ in 1 2 3 4; do sleep 5; sample; done
say "BREAK"; break_it >/dev/null 2>&1
result=PASS
if wait_for 90 "$expected"; then say "DETECTED $expected"; else say "NOT AS EXPECTED, wanted: $expected"; result=FAIL; fi
say "FIX"; fix_it >/dev/null 2>&1
if wait_for 90 "-"; then say "RECOVERED"; else say "ALERTS DID NOT CLEAR"; result=FAIL; fi
say "END $result"
[ $result = PASS ]
