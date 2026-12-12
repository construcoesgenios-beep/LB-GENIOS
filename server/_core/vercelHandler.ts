import { app } from "./app";

export const config = {
  api: { bodyParser: { sizeLimit: "4mb" } },
};

export default function handler(req: any, res: any) {
  const route = req.query?.path;
  const procedurePath = Array.isArray(route)
    ? route.join("/")
    : typeof route === "string"
      ? route
      : "";

  const queryString =
    typeof req.url === "string" ? (req.url.split("?", 2)[1] ?? "") : "";
  const query = new URLSearchParams(queryString);
  query.delete("path");

  const params = query.toString();
  if (procedurePath === "oauth" || procedurePath.startsWith("oauth/")) {
    req.url = `/api/${procedurePath}${params ? `?${params}` : ""}`;
  } else {
    req.url = `/api/trpc${procedurePath ? `/${procedurePath}` : ""}${params ? `?${params}` : ""}`;
  }
  return app(req, res);
}
