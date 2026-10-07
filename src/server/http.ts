import { NextResponse } from "next/server";
import { ZodError } from "zod";
export function checkOrigin(request: Request) {
  const origin = request.headers.get("origin");
  if (
    origin &&
    origin !== new URL(request.url).origin &&
    new URL(origin).host !== request.headers.get("host") &&
    origin !== process.env.NEXT_PUBLIC_APP_URL
  )
    throw new Error("FORBIDDEN");
  const length = Number(request.headers.get("content-length"));
  if (length > 2_000_000) throw new Error("请求过大");
}
export function fail(e: unknown) {
  const message = e instanceof Error ? e.message : "请求失败";
  const status =
    message === "UNAUTHORIZED"
      ? 401
      : message === "FORBIDDEN"
        ? 403
        : message === "CONFLICT"
          ? 409
          : e instanceof ZodError
            ? 400
            : 400;
  return NextResponse.json(
    {
      error:
        e instanceof ZodError
          ? e.issues.map((x) => x.message).join("；")
          : message === "UNAUTHORIZED"
            ? "请先登录"
            : message === "FORBIDDEN"
              ? "没有操作权限"
              : message,
    },
    { status },
  );
}
export const json = (data: unknown) =>
  NextResponse.json(data, { headers: { "Cache-Control": "no-store" } });
