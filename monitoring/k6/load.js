import http from "k6/http";
import { check, sleep } from "k6";

const BASE_URL = __ENV.BASE_URL;
const ROUTES = __ENV.ROUTES.split(",").map((r) => r.trim()).filter(Boolean);

export const options = {
  vus: Number(__ENV.VUS),
  duration: __ENV.DURATION,
};

export default function () {
  for (const route of ROUTES) {
    // `name` is the normalized route label on the dashboard; never put IDs in it.
    const res = http.get(`${BASE_URL}${route}`, { tags: { name: route } });
    check(res, { "status < 400": (r) => r.status < 400 });
    sleep(1);
  }
}
